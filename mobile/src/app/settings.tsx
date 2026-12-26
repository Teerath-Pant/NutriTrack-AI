import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { Button, Chips, Field } from '@/components/form';
import { Heading, Muted, Page } from '@/components/ui';
import { getProfile, updateProfile, type Profile } from '@/database/repository';
import type { Db } from '@/database/types';
import type { ExpenditureMode } from '@/features/activity/energy';
import { useData } from '@/features/use-data';
import { parseAmount } from '@/utils/input';

const SECTIONS = [
  ['Profile', [['age', 'Age'], ['heightCm', 'Height (cm)'], ['startingWeightKg', 'Starting weight (kg)'], ['targetWeightKg', 'Target weight (kg)']]],
  ['Nutrition targets', [['calorieTarget', 'Calories (kcal)'], ['proteinTarget', 'Protein (g)'], ['carbsTarget', 'Carbohydrates (g)'], ['fatTarget', 'Fat (g)'], ['fiberTarget', 'Fiber (g)']]],
  ['Energy burned', [['gymDayKcal', 'Gym day estimate (kcal)'], ['restDayKcal', 'Rest day estimate (kcal)'], ['activityMultiplier', 'Activity multiplier']]],
] as const;

const MODES = [['manual', 'My estimate'], ['tdee', 'BMR × multiplier'], ['component', 'Components']] as const;

export default function SettingsScreen() {
  const { data: profile, error, run } = useData(useCallback((db: Db) => getProfile(db), []));
  if (!profile) return <Page><Muted>{error ?? 'Loading…'}</Muted></Page>;
  return <ProfileForm profile={profile} save={(change) => run((db) => updateProfile(db, change))} />;
}

function ProfileForm({ profile, save }: { profile: Profile; save: (change: Partial<Profile>) => Promise<boolean> }) {
  const [name, setName] = useState(profile.name);
  const [mode, setMode] = useState<ExpenditureMode>(profile.expenditureMode);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(SECTIONS.flatMap(([, fields]) => fields.map(([key]) => [key, String(profile[key])]))),
  );

  async function submit() {
    const change: Record<string, number | string> = { name: name.trim(), expenditureMode: mode };
    for (const [, fields] of SECTIONS) {
      for (const [key, label] of fields) {
        const value = parseAmount(values[key]);
        if (!value) return Alert.alert('Check the form', `${label} must be a number above zero.`);
        change[key] = value;
      }
    }
    if (!change.name) return Alert.alert('Check the form', 'Name cannot be empty.');
    if (await save(change as Partial<Profile>)) Alert.alert('Saved');
  }

  return (
    <Page>
      <Button label="App, AI and reminders" variant="secondary" onPress={() => router.push('/preferences')} />
      <Field label="Name" value={name} onChangeText={setName} />
      {SECTIONS.map(([title, fields]) => (
        <Section key={title} title={title}>
          {fields.map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={values[key]}
              onChangeText={(text) => setValues((old) => ({ ...old, [key]: text }))}
              keyboardType="decimal-pad"
            />
          ))}
        </Section>
      ))}
      <Heading>How to estimate energy burned</Heading>
      <Chips options={MODES} value={mode} onChange={setMode} />
      <Muted>These are estimates, not measurements.</Muted>
      <Button label="Save settings" onPress={submit} />
    </Page>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Heading>{title}</Heading>
      {children}
    </>
  );
}
