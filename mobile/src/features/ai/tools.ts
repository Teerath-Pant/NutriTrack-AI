import { addActivity, getDayEnergy, getRange, getWeights, logWeight, setDayType } from '@/database/tracking';
import {
  addFood, confirmDay, getDay, removeEntry, replaceEntry, setQuantity, setStatus, skipMeal,
  summarizeDay, undo, type Entry, type EntryRef,
} from '@/database/day';
import { basisIn, createFood, getFood, searchFoods, type NewFood } from '@/database/foods';
import { addPlanItem, listPlans, removeItem, updateItem } from '@/database/plans';
import { getActivePlan, getProfile } from '@/database/repository';
import type { MealType } from '@/database/seed';
import type { Db } from '@/database/types';
import { ACTIVITY_TYPES } from '@/features/activity/energy';
import { scaleNutrition, sumNutrition } from '@/features/nutrition/calc';
import { weightStats } from '@/features/progress/stats';
import { addDays } from '@/utils/date';

/** Something the model asked for that only the user may apply. */
export type Pending =
  | { kind: 'plan_quantity'; label: string; planItemId: number; quantity: number }
  | { kind: 'plan_add'; label: string; foodId: number; quantity: number; unit: string; meal: MealType }
  | { kind: 'plan_remove'; label: string; planItemId: number }
  | { kind: 'new_food'; label: string; food: NewFood };

export type ToolContext = {
  db: Db;
  today: string;
  requestId: string;
  /** One date per change made to a day, so each can be undone. */
  changes: string[];
  pending: Pending[];
};

const MEAL_TYPES = ['breakfast', 'lunch', 'snack', 'dinner', 'extra', 'daily'];
type Args = Record<string, unknown>;

function fail(message: string): never {
  throw new Error(message);
}

const text = (a: Args, key: string) =>
  typeof a[key] === 'string' && (a[key] as string).trim() ? (a[key] as string).trim() : fail(`${key} is required`);
const positive = (a: Args, key: string) =>
  typeof a[key] === 'number' && Number.isFinite(a[key]) && (a[key] as number) > 0
    ? (a[key] as number)
    : fail(`${key} must be a number above zero`);
const optional = (a: Args, key: string) => (a[key] === undefined || a[key] === null ? null : positive(a, key));
const nutrient = (a: Args, key: string) => {
  const value = a[key];
  if (value === undefined || value === null) return null;
  return typeof value === 'number' && value >= 0 ? value : fail(`${key} must be zero or more`);
};
const meal = (a: Args) =>
  MEAL_TYPES.includes(a.meal as string) ? (a.meal as MealType) : fail(`meal must be one of ${MEAL_TYPES}`);

function date(a: Args, today: string, key = 'date'): string {
  const value = text(a, key);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) fail('date must be YYYY-MM-DD');
  if (value > today) fail('Food and activity cannot be logged for a future date');
  return value;
}

const refOf = (entry: Entry) => (entry.id !== null ? `log:${entry.id}` : `plan:${entry.planItemId}`);

function ref(a: Args): EntryRef {
  const match = /^(log|plan):(\d+)$/.exec(text(a, 'ref')) ?? fail('ref must come from get_day');
  return match[1] === 'log' ? { id: Number(match[2]), planItemId: null } : { id: null, planItemId: Number(match[2]) };
}

async function entryName(db: Db, day: string, target: EntryRef) {
  const entry = (await getDay(db, day)).find((e) =>
    target.id !== null ? e.id === target.id : e.planItemId === target.planItemId);
  return entry ?? fail('That item is not on this day. Call get_day again.');
}

async function portion(db: Db, a: Args) {
  const food = await getFood(db, positive(a, 'foodId'));
  const quantity = positive(a, 'quantity');
  const unit = text(a, 'unit');
  if (!food.units.includes(unit)) fail(`${food.name} can only be measured in ${food.units.join(', ')}`);
  return { food, quantity, unit, nutrition: scaleNutrition({ ...food, basisQuantity: basisIn(food, unit) }, quantity) };
}

async function describeDay(db: Db, day: string) {
  const entries = await getDay(db, day);
  const { consumed, planned } = summarizeDay(entries);
  const energy = await getDayEnergy(db, day);
  return {
    date: day,
    items: entries.map((e) => ({
      ref: refOf(e), meal: e.mealType, name: e.name, quantity: e.quantity, unit: e.unit,
      status: e.status, ...scaleNutrition(e, e.quantity),
    })),
    consumed,
    planned,
    estimatedBurned: energy.burned,
    dayType: energy.dayType,
    estimatedDeficit: energy.balance,
  };
}

type Schema = Record<string, { type: string; description?: string; enum?: string[]; items?: object }>;
const tool = (name: string, description: string, properties: Schema = {}, required = Object.keys(properties)) => ({
  type: 'function',
  name,
  description,
  parameters: { type: 'object', properties, required },
});

const DATE = { type: 'string', description: 'YYYY-MM-DD' };
const REF = { type: 'string', description: 'Item ref from get_day' };
const MEAL = { type: 'string', enum: MEAL_TYPES };
const NUM = { type: 'number' };
const STR = { type: 'string' };
const PORTION = { foodId: { type: 'integer' }, quantity: NUM, unit: STR };

export const TOOLS = [
  tool('get_profile', "The user's profile, targets and weight progress"),
  tool('get_day', 'Food items, totals and energy balance for one date. Changes nothing.', { date: DATE }),
  tool('get_report', 'Per-day intake, burn and deficit for the last N days. Changes nothing.', { days: { type: 'integer' } }),
  tool('get_diet_plan', 'The permanent diet plan with planItemIds. Changes nothing.'),
  tool('search_food', 'Search saved foods. Returns ids, units and nutrition.', { query: STR }),
  tool('calculate', 'Nutrition of hypothetical portions. Changes nothing.', {
    items: { type: 'array', items: { type: 'object', properties: PORTION, required: Object.keys(PORTION) } },
  }),
  tool('add_food', 'Record food eaten on a date', { date: DATE, ...PORTION, meal: MEAL }),
  tool('set_quantity', 'Set how much of an item was eaten (marks it eaten)', { date: DATE, ref: REF, quantity: NUM }),
  tool('mark_eaten', 'Mark one planned item eaten as planned', { date: DATE, ref: REF }),
  tool('skip_item', 'Mark one item as not eaten', { date: DATE, ref: REF }),
  tool('skip_meal', 'Skip a whole meal', { date: DATE, meal: MEAL }),
  tool('remove_item', 'Remove an item from a date', { date: DATE, ref: REF }),
  tool('replace_item', 'Replace one item with another food on a date', { date: DATE, ref: REF, ...PORTION }),
  tool('confirm_day', 'Mark all still-planned items eaten. Only when the user says they ate the regular diet.', { date: DATE }),
  tool('undo_last', 'Undo the latest food change on a date', { date: DATE }),
  tool('log_activity', 'Record exercise or steps', {
    date: DATE, type: { type: 'string', enum: ACTIVITY_TYPES.map(([key]) => key) },
    durationMinutes: NUM, distanceKm: NUM, steps: { type: 'integer' },
    intensity: { type: 'string', enum: ['low', 'moderate', 'high'] }, calories: NUM,
  }, ['date', 'type']),
  tool('set_day_type', 'Mark a date as a gym or rest day', { date: DATE, dayType: { type: 'string', enum: ['gym', 'rest'] } }),
  tool('log_weight', 'Record body weight', { date: DATE, weightKg: NUM }),
  tool('propose_plan_quantity', 'Propose a PERMANENT quantity change. The user must confirm.', { planItemId: { type: 'integer' }, quantity: NUM }),
  tool('propose_plan_add', 'Propose adding a food PERMANENTLY to the plan. The user must confirm.', { ...PORTION, meal: MEAL }),
  tool('propose_plan_remove', 'Propose removing a plan item PERMANENTLY. The user must confirm.', { planItemId: { type: 'integer' } }),
  tool('propose_food', 'Propose saving a food that search_food did not find. The user must confirm the values. State whether they came from the user or are your estimate.', {
    name: STR, basisQuantity: NUM, basisUnit: { type: 'string', enum: ['g', 'ml', 'piece', 'cup', 'serving', 'packet'] },
    calories: NUM, protein: NUM, carbs: NUM, fat: NUM, fiber: NUM, fromUser: { type: 'boolean' },
  }, ['name', 'basisQuantity', 'basisUnit', 'calories', 'fromUser']),
];

export async function runTool(context: ToolContext, name: string, args: Args, callId: string): Promise<unknown> {
  const { db, today, changes, pending } = context;
  const requestId = `${context.requestId}:${callId}`;
  const changed = async (day: string) => {
    changes.push(day);
    return describeDay(db, day);
  };
  const planItem = async () =>
    (await getActivePlan(db)).find((i) => i.id === args.planItemId) ?? fail('Unknown planItemId. Call get_diet_plan.');
  const propose = (item: Pending) => {
    pending.push(item);
    return { status: 'waiting for the user to confirm; nothing has changed yet' };
  };

  switch (name) {
    case 'get_profile': {
      const profile = await getProfile(db);
      return { profile, weight: weightStats(await getWeights(db), profile.startingWeightKg, profile.targetWeightKg, today) };
    }
    case 'get_day':
      return describeDay(db, date(args, today));
    case 'get_report': {
      const days = Math.min(Math.round(positive(args, 'days')), 92);
      return { days: await getRange(db, addDays(today, 1 - days), today), weights: (await getWeights(db)).slice(-days) };
    }
    case 'get_diet_plan':
      return (await getActivePlan(db)).map((i) => ({
        planItemId: i.id, foodId: i.foodId, meal: i.mealType, name: i.name, quantity: i.quantity, unit: i.unit, ...i.nutrition,
      }));
    case 'search_food': {
      const query = typeof args.query === 'string' ? args.query : '';
      return (await searchFoods(db, query)).slice(0, 15).map((f) => ({
        foodId: f.id, name: f.name, per: `${f.basisQuantity} ${f.basisUnit}`, units: f.units,
        calories: f.calories, protein: f.protein, verification: f.verificationStatus,
      }));
    }
    case 'calculate': {
      const items = Array.isArray(args.items) ? (args.items as Args[]) : fail('items must be a list');
      const parts = [];
      for (const item of items) parts.push(await portion(db, item));
      return { items: parts.map((p) => ({ name: p.food.name, ...p.nutrition })), total: sumNutrition(parts.map((p) => p.nutrition)) };
    }
    case 'add_food': {
      const day = date(args, today);
      const mealType = meal(args);
      const { food, quantity, unit } = await portion(db, args);
      if (await db.getFirstAsync('SELECT 1 FROM daily_food_logs WHERE request_id = ?', requestId)) return describeDay(db, day);
      await addFood(db, day, { foodId: food.id, quantity, unit, mealType, requestId });
      return changed(day);
    }
    case 'set_quantity': {
      const day = date(args, today);
      await setQuantity(db, day, ref(args), positive(args, 'quantity'));
      return changed(day);
    }
    case 'mark_eaten':
    case 'skip_item': {
      const day = date(args, today);
      await setStatus(db, day, ref(args), name === 'skip_item' ? 'skipped' : 'consumed');
      return changed(day);
    }
    case 'skip_meal': {
      const day = date(args, today);
      await skipMeal(db, day, meal(args));
      return changed(day);
    }
    case 'remove_item': {
      const day = date(args, today);
      await removeEntry(db, day, ref(args));
      return changed(day);
    }
    case 'replace_item': {
      const day = date(args, today);
      const target = ref(args);
      const { food, quantity, unit } = await portion(db, args);
      const current = await entryName(db, day, target);
      await replaceEntry(db, day, target, { foodId: food.id, quantity, unit, mealType: current.mealType, requestId });
      return changed(day);
    }
    case 'confirm_day': {
      const day = date(args, today);
      await confirmDay(db, day);
      return changed(day);
    }
    case 'undo_last': {
      const day = date(args, today);
      return { undone: await undo(db, day), ...(await describeDay(db, day)) };
    }
    case 'log_activity': {
      const type = ACTIVITY_TYPES.find(([key]) => key === args.type)?.[0] ?? fail('Unknown activity type');
      const activity = {
        date: date(args, today), type,
        durationMinutes: optional(args, 'durationMinutes'), distanceKm: optional(args, 'distanceKm'),
        steps: optional(args, 'steps'), intensity: typeof args.intensity === 'string' ? args.intensity : 'moderate',
        calories: optional(args, 'calories'), externalId: requestId,
      };
      await addActivity(db, activity);
      return { saved: activity };
    }
    case 'set_day_type': {
      const dayType = args.dayType === 'gym' || args.dayType === 'rest' ? args.dayType : fail('dayType must be gym or rest');
      const day = date(args, today);
      await setDayType(db, day, dayType);
      return { saved: { date: day, dayType } };
    }
    case 'log_weight': {
      const weightKg = positive(args, 'weightKg');
      if (weightKg < 30 || weightKg > 300) fail('That weight does not look right');
      const day = date(args, today);
      await logWeight(db, { date: day, weightKg, notes: '' });
      return { saved: { date: day, weightKg } };
    }
    case 'propose_plan_quantity': {
      const item = await planItem();
      const quantity = positive(args, 'quantity');
      return propose({ kind: 'plan_quantity', planItemId: item.id, quantity, label: `Always have ${quantity} ${item.unit} ${item.name} (now ${item.quantity})` });
    }
    case 'propose_plan_add': {
      const mealType = meal(args);
      const { food, quantity, unit } = await portion(db, args);
      return propose({ kind: 'plan_add', foodId: food.id, quantity, unit, meal: mealType, label: `Always add ${quantity} ${unit} ${food.name} to ${mealType}` });
    }
    case 'propose_plan_remove': {
      const item = await planItem();
      return propose({ kind: 'plan_remove', planItemId: item.id, label: `Remove ${item.name} from the plan` });
    }
    case 'propose_food': {
      const food: NewFood = {
        name: text(args, 'name'), basisQuantity: positive(args, 'basisQuantity'), basisUnit: text(args, 'basisUnit'),
        nutrition: {
          calories: nutrient(args, 'calories') ?? fail('calories is required'),
          protein: nutrient(args, 'protein'), carbs: nutrient(args, 'carbs'),
          fat: nutrient(args, 'fat'), fiber: nutrient(args, 'fiber'),
        },
        source: args.fromUser === true ? 'told to the assistant' : 'AI estimate',
        verificationStatus: args.fromUser === true ? 'user-provided' : 'estimate',
      };
      return propose({
        kind: 'new_food', food,
        label: `Save food "${food.name}": ${food.nutrition.calories} kcal, ${food.nutrition.protein ?? '?'} g protein per ${food.basisQuantity} ${food.basisUnit} (${food.source})`,
      });
    }
    default:
      return fail(`Unknown tool ${name}`);
  }
}

export async function applyPending(db: Db, today: string, item: Pending): Promise<void> {
  if (item.kind === 'new_food') {
    await createFood(db, item.food);
    return;
  }
  if (item.kind === 'plan_add') {
    const plan = (await listPlans(db)).find((p) => p.isActive) ?? fail('No active plan');
    await addPlanItem(db, today, plan.id, { foodId: item.foodId, quantity: item.quantity, unit: item.unit, mealType: item.meal });
    return;
  }
  const current = (await getActivePlan(db)).find((i) => i.id === item.planItemId) ?? fail('That plan item is gone');
  if (item.kind === 'plan_remove') await removeItem(db, today, current);
  else await updateItem(db, today, current, { quantity: item.quantity });
}
