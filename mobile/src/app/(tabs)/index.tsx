import { Link, router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Button, Field } from '@/components/form';
import { MacroBar } from '@/components/macro-bar';
import { DateNav } from '@/components/date-nav';
import { MealList } from '@/components/meal-list';
import { Sheet } from '@/components/sheet';
import { Stat } from '@/components/stat';
import { Card, Heading, Muted, Screen } from '@/components/ui';
import colors from '@/constants/colors.json';
import { MEALS, unitLabel } from '@/constants/meals';
import {
  confirmDay,
  confirmMeal,
  getDay,
  removeEntry,
  setQuantity,
  setStatus,
  skipMeal,
  summarizeDay,
  undo,
  type Entry,
} from '@/database/day';
import { getProfile } from '@/database/repository';
import { getDayEnergy, getWeights } from '@/database/tracking';
import type { Db } from '@/database/types';
import { scaleNutrition } from '@/features/nutrition/calc';
import { weightStats } from '@/features/progress/stats';
import { useData } from '@/features/use-data';
import { istDateKey, istGreeting } from '@/utils/date';
import { parseAmount } from '@/utils/input';

const loadHome = async (db: Db, date: string) => ({
  date,
  profile: await getProfile(db),
  entries: await getDay(db, date),
  energy: await getDayEnergy(db, date),
  weights: await getWeights(db),
});

function note(entry: Entry): string | undefined {
  if (entry.status === 'skipped') return 'Nahi khaya (skip)';
  if (entry.status === 'planned') return undefined;
  if (entry.plannedQuantity === null) return 'Plan ke alawa';
  if (entry.quantity !== entry.plannedQuantity) {
    return `Plan mein ${entry.plannedQuantity} ${unitLabel(entry.unit)} tha`;
  }
  return undefined;
}

export default function HomeScreen() {
  const now = new Date();
  const today = istDateKey(now);
  // null follows today, so the screen rolls over at midnight in India.
  const [picked, setPicked] = useState<string | null>(null);
  // A template string tells the React compiler this is a plain value that cannot change.
  const date = `${picked ?? today}`;
  const [selected, setSelected] = useState<Entry>();
  const [quantity, setQuantityText] = useState('');
  const [feedback, setFeedback] = useState<{ date: string; text: string }>();

  const { data, error, run, reload } = useData(useCallback((db: Db) => loadHome(db, date), [date]));

  if (!data || data.date !== date) {
    return (
      <Screen>
        <Card>
          <Text className={`font-inter text-sm ${error ? 'text-error' : 'text-secondary'}`}>
            {error ? `Could not load your data: ${error}` : 'Loading…'}
          </Text>
        </Card>
      </Screen>
    );
  }

  const { profile, entries, energy, weights } = data;
  const weight = weightStats(weights, profile.startingWeightKg, profile.targetWeightKg, today);
  const { consumed } = summarizeDay(entries);
  const left = Math.round(profile.calorieTarget - (consumed.calories ?? 0));
  const logged = entries.some((entry) => entry.id !== null);
  const unconfirmed = entries.filter((entry) => entry.status === 'planned').length;
  const goTo = (next: string) => {
    setFeedback(undefined);
    setPicked(next === today ? null : next);
  };

  async function apply(text: string, change: Parameters<typeof run>[0]) {
    setSelected(undefined);
    if (await run(change)) setFeedback({ date, text });
  }

  const amount = parseAmount(quantity);
  const mealLabel = (entry: Entry) => MEALS.find(([type]) => type === entry.mealType)![1].toLowerCase();

  return (
    <Screen
      onRefresh={reload}
      header={
        <View className="gap-2">
          <View className="flex-row items-center gap-3">
            <Text numberOfLines={1} adjustsFontSizeToFit className="flex-1 font-inter-bold text-lg text-primary">
              {`${istGreeting(now)}, ${profile.name.split(' ')[0]}`}
            </Text>
            <Link href="/settings" asChild>
              <Pressable accessibilityLabel="Settings" className="h-12 w-12 items-center justify-center">
                <Settings color={colors.secondary} size={24} />
              </Pressable>
            </Link>
          </View>
          <DateNav date={date} onChange={goTo} />
        </View>
      }
      footer={
        feedback?.date === date ? (
          <View accessibilityLiveRegion="polite" className="flex-row items-center gap-3 border-t border-border bg-elevated px-4 py-2">
            <Text className="flex-1 font-inter-medium text-sm text-primary">{feedback.text}</Text>
            <Button
              label="Wapas lo"
              variant="secondary"
              onPress={async () => {
                if (await run((db) => undo(db, date))) setFeedback(undefined);
              }}
            />
            <Button label="OK" variant="secondary" onPress={() => setFeedback(undefined)} />
          </View>
        ) : null
      }>
      <Card>
        <Text className="font-inter-bold text-3xl text-primary">
          {`${Math.abs(left)} kcal ${left < 0 ? 'zyada' : 'baaki'}`}
        </Text>
        <View className="mt-3 gap-3">
          <MacroBar label="Calories" unit="kcal" consumed={consumed.calories ?? 0} target={profile.calorieTarget} color={left < 0 ? colors.error : colors.accent} />
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {([
              ['Protein', consumed.protein, profile.proteinTarget, colors.protein],
              ['Carbs', consumed.carbs, profile.carbsTarget, colors.carbs],
              ['Fat', consumed.fat, profile.fatTarget, colors.fat],
              ['Fiber', consumed.fiber, profile.fiberTarget, colors.fiber],
            ] as const).map(([label, eaten, target, color]) => (
              <View key={label} className="w-[47%]">
                <MacroBar label={label} consumed={eaten ?? 0} target={target} color={color} />
              </View>
            ))}
          </View>
        </View>
      </Card>

      <View className="gap-1">
        <Heading>Aaj ka khana</Heading>
        <Muted>Khaya to ○ dabao. Quantity badalni ho ya skip karna ho to naam dabao.</Muted>
      </View>
      <MealList
        onEatMeal={(mealType) => void apply('Meal khaya mark ho gaya', (db) => confirmMeal(db, date, mealType))}
        rows={entries.map((entry) => ({
          key: entry.id !== null ? `log-${entry.id}` : `plan-${entry.planItemId}`,
          mealType: entry.mealType,
          name: entry.name,
          quantity: entry.quantity,
          unit: entry.unit,
          nutrition: scaleNutrition(entry, entry.quantity),
          note: note(entry),
          dimmed: entry.status === 'skipped',
          eaten: entry.status === 'consumed',
          onToggle:
            entry.plannedQuantity === null
              ? undefined
              : () =>
                  void apply(
                    entry.status === 'consumed' ? `${entry.name}: tick hataya` : `${entry.name}: khaya`,
                    (db) => setStatus(db, date, entry, entry.status === 'consumed' ? 'planned' : 'consumed'),
                  ),
          onPress: () => {
            setSelected(entry);
            setQuantityText(String(entry.quantity));
          },
        }))}
      />

      <Button label="+ Kuch aur khaya? Jodo" onPress={() => router.push({ pathname: '/food/add', params: { date } })} />
      {unconfirmed > 0 && (
        <Button
          label="Poora din plan jaisa khaya"
          variant="secondary"
          onPress={() =>
            Alert.alert('Poora din mark karein?', `Bache hue ${unconfirmed} item khaye hue mark honge.`, [
              { text: 'Nahi', style: 'cancel' },
              { text: 'Haan', onPress: () => void apply('Poora din khaya mark ho gaya', (db) => confirmDay(db, date)) },
            ])
          }
        />
      )}
      {logged && (
        <Button label="Aakhri badlav wapas lo" variant="secondary" onPress={() => apply('Wapas le liya', (db) => undo(db, date))} />
      )}

      <Card>
        <Heading>Vajan aur energy</Heading>
        <View className="mt-3 flex-row">
          <Stat label="Vajan" value={weight.current === null ? '—' : `${weight.current} kg`} />
          <Stat label="Target" value={`${profile.targetWeightKg} kg`} />
          <Stat label={`Burn (${energy.dayType} day, andaaza)`} value={`${energy.burned}`} />
          <Stat
            label={energy.balance !== null && energy.balance < 0 ? 'Surplus' : 'Deficit'}
            value={energy.balance === null ? '—' : `${Math.abs(energy.balance)}`}
          />
        </View>
      </Card>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button label="Vajan likho" variant="secondary" onPress={() => router.push('/progress')} />
        </View>
        <View className="flex-1">
          <Button label="Gym likho" variant="secondary" onPress={() => router.push('/workout')} />
        </View>
      </View>

      {selected && (
        <Sheet title={selected.name} onClose={() => setSelected(undefined)}>
          <Field label={`Kitna khaya (${unitLabel(selected.unit)})`} value={quantity} onChangeText={setQuantityText} keyboardType="decimal-pad" />
          <Button
            label="Khaya, save karo"
            disabled={!amount}
            onPress={() => apply(`${selected.name} saved`, (db) => setQuantity(db, date, selected, amount!))}
          />
          {selected.status !== 'skipped' && selected.plannedQuantity !== null && (
            <Button label="Aaj nahi khaya" variant="secondary" onPress={() => apply(`${selected.name} skipped`, (db) => setStatus(db, date, selected, 'skipped'))} />
          )}
          {selected.status !== 'planned' && selected.plannedQuantity !== null && (
            <Button label="Tick hatao" variant="secondary" onPress={() => apply(`${selected.name} back to planned`, (db) => setStatus(db, date, selected, 'planned'))} />
          )}
          <Button
            label="Iski jagah kuch aur khaya"
            variant="secondary"
            onPress={() => {
              setSelected(undefined);
              router.push({
                pathname: '/food/add',
                params: {
                  date,
                  meal: selected.mealType,
                  ...(selected.id !== null
                    ? { replaceId: String(selected.id) }
                    : { replacePlanItemId: String(selected.planItemId) }),
                },
              });
            }}
          />
          {selected.plannedQuantity !== null ? (
            <Button label={`Poora ${mealLabel(selected)} skip`} variant="danger" onPress={() => apply(`Skipped ${mealLabel(selected)}`, (db) => skipMeal(db, date, selected.mealType))} />
          ) : (
            <Button label="Hatao" variant="danger" onPress={() => apply(`${selected.name} removed`, (db) => removeEntry(db, date, selected))} />
          )}
        </Sheet>
      )}
    </Screen>
  );
}
