import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Chips, Field } from '@/components/form';
import { Card, Heading, Muted, Page } from '@/components/ui';
import colors from '@/constants/colors.json';
import type { Db } from '@/database/types';
import {
  addExercise,
  BODY_PARTS,
  describeSet,
  listExercises,
  listSets,
  records,
  type BodyPart,
} from '@/database/workouts';
import { useData } from '@/features/use-data';

const load = async (db: Db, bodyPart: BodyPart) => ({
  bodyPart,
  exercises: await Promise.all(
    (await listExercises(db, bodyPart)).map(async (exercise) => ({
      ...exercise,
      best: records(await listSets(db, exercise.id)).maxWeight,
    })),
  ),
});

export default function WorkoutScreen() {
  const [bodyPart, setBodyPart] = useState<BodyPart>('chest');
  const [name, setName] = useState('');
  const { data, error, run } = useData(useCallback((db: Db) => load(db, bodyPart), [bodyPart]));
  const label = BODY_PARTS.find(([key]) => key === bodyPart)![1];

  return (
    <Page>
      <Muted>1. Body part chuno  2. Exercise jodo  3. Exercise dabakar set likho</Muted>
      <Chips options={BODY_PARTS} value={bodyPart} onChange={setBodyPart} />
      {error ? <Muted>{error}</Muted> : null}
      {data?.bodyPart === bodyPart && data.exercises.length === 0 && (
        <Muted>{`${label} ki koi exercise nahi hai. Neeche jodo.`}</Muted>
      )}
      {data?.bodyPart === bodyPart &&
        data.exercises.map((exercise) => (
          <Pressable
            key={exercise.id}
            accessibilityRole="button"
            android_ripple={{ color: colors.border }}
            onPress={() => router.push({ pathname: '/workout/[id]', params: { id: exercise.id } })}
            className="min-h-12 justify-center rounded-xl border border-border bg-surface px-4 py-3">
            <Text className="font-inter-semibold text-base text-primary">{exercise.name}</Text>
            <Text className="font-inter text-sm text-secondary">
              {exercise.best ? `Max: ${describeSet(exercise.best)}` : 'Set likhne ke liye dabao'}
            </Text>
          </Pressable>
        ))}
      <Card>
        <View className="gap-3">
          <Heading>{`Nayi ${label} exercise`}</Heading>
          <Field label="Exercise ka naam" value={name} onChangeText={setName} />
          <Button
            label="Exercise jodo"
            disabled={!name.trim()}
            onPress={async () => {
              if (await run((db) => addExercise(db, bodyPart, name))) setName('');
            }}
          />
        </View>
      </Card>
    </Page>
  );
}
