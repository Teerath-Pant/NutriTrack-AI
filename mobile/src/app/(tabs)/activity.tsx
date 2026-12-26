import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { DateNav } from '@/components/date-nav';
import { Button, Chips, Field } from '@/components/form';
import { Row } from '@/components/stat';
import { Card, Heading, Muted, Screen, Title } from '@/components/ui';
import { addActivity, deleteActivity, getDayEnergy, listActivities, setDayType } from '@/database/tracking';
import { getProfile } from '@/database/repository';
import type { Db } from '@/database/types';
import { ACTIVITY_TYPES, netActivityKcal } from '@/features/activity/energy';
import { useData } from '@/features/use-data';
import { istDateKey } from '@/utils/date';
import { parseAmount } from '@/utils/input';

const INTENSITY = [['low', 'Low'], ['moderate', 'Moderate'], ['high', 'High']] as const;
const MODE_LABEL = { manual: 'your daily estimate', tdee: 'BMR × multiplier', component: 'BMR plus components' };

const load = async (db: Db, date: string) => ({
  date,
  profile: await getProfile(db),
  energy: await getDayEnergy(db, date),
  activities: await listActivities(db, date),
});

export default function ActivityScreen() {
  const [picked, setPicked] = useState<string | null>(null);
  const date = `${picked ?? istDateKey(new Date())}`;
  const [type, setType] = useState<(typeof ACTIVITY_TYPES)[number][0]>('weights');
  const [intensity, setIntensity] = useState<'low' | 'moderate' | 'high'>('moderate');
  const [form, setForm] = useState({ duration: '', distance: '', steps: '', calories: '' });
  const { data, error, run } = useData(useCallback((db: Db) => load(db, date), [date]));
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChangeText: (text: string) => setForm((old) => ({ ...old, [key]: text })),
    keyboardType: 'decimal-pad' as const,
  });

  async function save() {
    const duration = parseAmount(form.duration);
    const steps = parseAmount(form.steps);
    const calories = parseAmount(form.calories);
    if (type === 'steps' ? !steps : !duration && !calories) {
      return Alert.alert('Check the form', type === 'steps' ? 'Enter the step count.' : 'Enter a duration or the calories.');
    }
    const ok = await run((db) =>
      addActivity(db, {
        date,
        type,
        durationMinutes: duration,
        distanceKm: parseAmount(form.distance),
        steps: type === 'steps' ? Math.round(steps!) : null,
        intensity: type === 'steps' ? null : intensity,
        calories,
      }),
    );
    if (ok) setForm({ duration: '', distance: '', steps: '', calories: '' });
  }

  const header = (
    <View className="gap-2">
      <Title>Gym aur activity</Title>
      <DateNav date={date} onChange={(next) => setPicked(next === istDateKey(new Date()) ? null : next)} />
    </View>
  );
  if (!data || data.date !== date) return <Screen header={header}><Muted>{error ?? 'Loading…'}</Muted></Screen>;
  const { energy, profile, activities } = data;

  return (
    <Screen header={header}>
      <Card>
        <View className="gap-2">
          <Heading>Weight training</Heading>
          <Muted>Har body part ki exercise, weight aur reps likho.</Muted>
          <Button label="Exercise aur sets likho" onPress={() => router.push('/workout')} />
        </View>
      </Card>

      <Card>
        <Heading>Day type</Heading>
        <View className="mt-2">
          <Chips
            options={[['gym', 'Gym day'], ['rest', 'Rest day']] as const}
            value={energy.dayType}
            onChange={(dayType) => run((db) => setDayType(db, date, dayType))}
          />
        </View>
        <View className="mt-3">
          <Row label="Estimated energy burned" value={`${energy.burned} kcal`} />
          <Muted>{`Estimate based on ${MODE_LABEL[profile.expenditureMode]}.${profile.expenditureMode === 'component' ? '' : ' Logged activities are not added on top, to avoid counting them twice.'}`}</Muted>
        </View>
      </Card>

      {activities.map((activity) => (
        <Card key={activity.id}>
          <Heading>{ACTIVITY_TYPES.find(([key]) => key === activity.type)?.[1] ?? activity.type}</Heading>
          <Muted>
            {[
              activity.steps ? `${activity.steps} steps` : null,
              activity.durationMinutes ? `${activity.durationMinutes} min` : null,
              activity.distanceKm ? `${activity.distanceKm} km` : null,
              activity.intensity,
              activity.type === 'steps' ? null : `about ${netActivityKcal(activity, profile.startingWeightKg)} kcal above resting`,
            ].filter(Boolean).join(' · ')}
          </Muted>
          <View className="mt-2">
            <Button label="Delete" variant="danger" onPress={() => run((db) => deleteActivity(db, activity.id))} />
          </View>
        </Card>
      ))}
      {activities.length === 0 && <Muted>Nothing logged for this day.</Muted>}

      <Card>
        <View className="gap-3">
          <Heading>Cardio, steps ya poora workout</Heading>
          <Muted>Calories ke andaaze ke liye. Sets aur reps upar wale button mein.</Muted>
          <Chips options={ACTIVITY_TYPES} value={type} onChange={setType} />
          {type === 'steps' ? (
            <Field label="Steps" {...field('steps')} />
          ) : (
            <>
              <Field label="Duration (minutes)" {...field('duration')} />
              <Field label="Distance in km (optional)" {...field('distance')} />
              <Chips options={INTENSITY} value={intensity} onChange={setIntensity} />
              <Field label="Calories, if your watch or machine shows them (optional)" {...field('calories')} />
            </>
          )}
          <Button label="Save activity" onPress={save} />
        </View>
      </Card>
    </Screen>
  );
}
