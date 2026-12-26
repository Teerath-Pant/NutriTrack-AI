import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Chart } from '@/components/charts';
import { DateNav } from '@/components/date-nav';
import { Button, Field } from '@/components/form';
import { Row } from '@/components/stat';
import { Card, Heading, Muted, Page } from '@/components/ui';
import colors from '@/constants/colors.json';
import type { Db } from '@/database/types';
import {
  addSet,
  deleteExercise,
  deleteSet,
  describeSet,
  getExercise,
  listSets,
  records,
  strengthTrend,
  TREND_LABEL,
  type WorkoutSet,
} from '@/database/workouts';
import { useData } from '@/features/use-data';
import { istDateKey } from '@/utils/date';
import { parseNutrient } from '@/utils/input';

const load = async (db: Db, id: number) => ({
  exercise: await getExercise(db, id),
  sets: await listSets(db, id),
});

const shortDate = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;

export default function ExerciseScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [picked, setPicked] = useState<string | null>(null);
  const date = `${picked ?? istDateKey(new Date())}`;
  const [form, setForm] = useState({ weight: '', solo: '', assisted: '' });
  const { data, error, run } = useData(useCallback((db: Db) => load(db, id), [id]));
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChangeText: (text: string) => setForm((old) => ({ ...old, [key]: text })),
    keyboardType: 'decimal-pad' as const,
  });

  if (!data?.exercise) return <Page><Muted>{error ?? 'Loading…'}</Muted></Page>;
  const { exercise, sets } = data;
  const best = records(sets);
  const days = [...new Set(sets.map((set) => set.date))];
  const trend = strengthTrend(sets);

  async function save() {
    // Blank counts as zero: body weight, or no reps of that kind.
    const [weightKg, soloReps, assistedReps] = [form.weight, form.solo, form.assisted].map(parseNutrient);
    if (weightKg === undefined || soloReps === undefined || assistedReps === undefined) {
      return Alert.alert('Check the form', 'Use numbers only.');
    }
    const ok = await run((db) =>
      addSet(db, {
        exerciseId: id,
        date,
        weightKg: weightKg ?? 0,
        soloReps: soloReps ?? 0,
        assistedReps: assistedReps ?? 0,
      }),
    );
    // The weight usually stays for the next set.
    if (ok) setForm((old) => ({ ...old, solo: '', assisted: '' }));
  }

  const confirm = (title: string, message: string, action: () => void) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: action },
    ]);

  const record = (label: string, set: WorkoutSet | null) => (
    <Row label={label} value={set ? `${describeSet(set)} (${shortDate(set.date)})` : '—'} />
  );

  return (
    <Page>
      <Stack.Screen options={{ title: exercise.name }} />

      <Card>
        <Heading>Ab tak ka best</Heading>
        {record('Sabse zyada weight', best.maxWeight)}
        {record('Sabse zyada solo reps', best.maxSolo)}
        {record('Support ke saath max reps', best.maxSupport)}
      </Card>

      <Card>
        <Heading>{trend ? `${TREND_LABEL[trend.trend]} · ${trend.days} din mein` : 'Progress'}</Heading>
        {trend ? (
          <>
            <Row label="Pehli baar" value={describeSet(trend.from)} />
            <Row label="Abhi" value={describeSet(trend.to)} />
          </>
        ) : (
          <Muted>Kisi aur din ka set save karoge to yahan fark dikhega.</Muted>
        )}
      </Card>

      <Card>
        <View className="gap-3">
          <Heading>Naya set likho</Heading>
          <Muted>Har set ke baad save karo. Solo = khud se, support = kisi ki madad se.</Muted>
          <DateNav date={date} onChange={(next) => setPicked(next === istDateKey(new Date()) ? null : next)} />
          <Field label="Weight kg (body weight ho to khali chhodo)" {...field('weight')} />
          <Field label="Solo reps (khud se)" {...field('solo')} />
          <Field label="Support wale reps" {...field('assisted')} />
          <Button label="Set save karo" onPress={save} />
        </View>
      </Card>

      {days.length > 0 && (
        <Chart
          title="Max weight per day"
          unit="kg"
          color={colors.accent}
          kind="line"
          points={[...days].reverse().slice(-20).map((day) => ({
            label: shortDate(day),
            value: Math.max(...sets.filter((set) => set.date === day).map((set) => set.weightKg)),
          }))}
        />
      )}

      {days.map((day) => (
        <Card key={day}>
          <Heading>{shortDate(day) + (day === istDateKey(new Date()) ? ' · Today' : '')}</Heading>
          {sets.filter((set) => set.date === day).map((set, index) => (
            <Pressable
              key={set.id}
              accessibilityRole="button"
              accessibilityHint="Deletes this set"
              android_ripple={{ color: colors.border }}
              onPress={() => confirm('Delete set?', describeSet(set), () => run((db) => deleteSet(db, set.id)))}
              className="min-h-12 justify-center">
              <Text className="font-inter text-sm text-primary">{`Set ${index + 1}: ${describeSet(set)}`}</Text>
            </Pressable>
          ))}
        </Card>
      ))}
      {days.length > 0 && <Muted>Galat set hatane ke liye us par dabao.</Muted>}

      <Button
        label="Exercise hatao"
        variant="danger"
        onPress={() =>
          confirm('Delete exercise?', `${exercise.name} and all its sets will be removed.`, async () => {
            // Leave first, so this screen does not reload a row that is gone.
            router.back();
            await run((db) => deleteExercise(db, id));
          })
        }
      />
    </Page>
  );
}
