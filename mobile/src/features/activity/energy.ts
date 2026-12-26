export type ExpenditureMode = 'manual' | 'tdee' | 'component';
export type DayType = 'gym' | 'rest';

export const ACTIVITY_TYPES = [
  ['weights', 'Weight training'],
  ['gym', 'Gym workout'],
  ['walking', 'Walking'],
  ['running', 'Running'],
  ['treadmill', 'Treadmill'],
  ['cycling', 'Cycling'],
  ['steps', 'Daily steps'],
  ['custom', 'Custom'],
] as const;

// Rough MET values (low, moderate, high), based on the Compendium of Physical Activities.
const MET: Record<string, [number, number, number]> = {
  weights: [3.5, 5, 6],
  gym: [3.5, 5, 7],
  walking: [2.8, 3.5, 4.3],
  running: [7, 9, 11],
  treadmill: [3.5, 7, 9],
  cycling: [4, 6.8, 8],
  custom: [3, 5, 7],
};
const LEVEL: Record<string, number> = { low: 0, moderate: 1, high: 2 };

export type ActivityInput = {
  type: string;
  durationMinutes: number | null;
  intensity: string | null;
  calories: number | null;
  steps?: number | null;
};

type Body = { weightKg: number; heightCm: number; age: number; gender: string };

/** Mifflin-St Jeor. */
export const bmr = ({ weightKg, heightCm, age, gender }: Body) =>
  10 * weightKg + 6.25 * heightCm - 5 * age + (gender === 'female' ? -161 : 5);

/** Energy above resting, so it can be added to BMR without counting rest twice. */
export function netActivityKcal(activity: ActivityInput, weightKg: number): number {
  if (activity.calories !== null) return activity.calories;
  const met = MET[activity.type]?.[LEVEL[activity.intensity ?? 'moderate'] ?? 1];
  if (!met || !activity.durationMinutes) return 0;
  return Math.round((met - 1) * weightKg * (activity.durationMinutes / 60));
}

// Component mode assumptions: everyday movement is 20% of BMR and covers the first 3000 steps;
// digesting food takes 10% of intake.
const NEAT_SHARE = 0.2;
const BASELINE_STEPS = 3000;
const KCAL_PER_STEP_PER_KG = 0.0005;
const TEF_SHARE = 0.1;
const ON_FOOT = ['walking', 'running', 'treadmill'];

export function expenditure(input: {
  profile: Body;
  mode: ExpenditureMode;
  dayType: DayType;
  gymDayKcal: number;
  restDayKcal: number;
  multiplier: number;
  intakeKcal: number;
  activities: ActivityInput[];
}): number {
  const { mode, profile, activities } = input;
  if (mode === 'manual') return input.dayType === 'gym' ? input.gymDayKcal : input.restDayKcal;
  if (mode === 'tdee') return Math.round(bmr(profile) * input.multiplier);

  const steps = Math.max(0, ...activities.map((a) => (a.type === 'steps' ? (a.steps ?? 0) : 0)));
  const stepKcal = Math.max(0, steps - BASELINE_STEPS) * profile.weightKg * KCAL_PER_STEP_PER_KG;
  const exercise = activities
    // Steps already include walking and running.
    .filter((a) => a.type !== 'steps' && !(steps > 0 && ON_FOOT.includes(a.type)))
    .reduce((total, a) => total + netActivityKcal(a, profile.weightKg), 0);
  return Math.round(
    bmr(profile) * (1 + NEAT_SHARE) + stepKcal + exercise + input.intakeKcal * TEF_SHARE,
  );
}
