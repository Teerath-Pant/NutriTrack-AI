import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { FoodPicker } from '@/components/food-picker';
import { Button, Field } from '@/components/form';
import { Card, Heading, Muted, Page } from '@/components/ui';
import { unitLabel } from '@/constants/meals';
import { basisIn, createRecipe, recipeTotal, type Food } from '@/database/foods';
import { scaleNutrition } from '@/features/nutrition/calc';
import { parseAmount } from '@/utils/input';

type Line = { food: Food; quantity: number; unit: string };

export default function NewRecipeScreen() {
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [servings, setServings] = useState('1');
  const [cookedWeight, setCookedWeight] = useState('');
  const [saving, setSaving] = useState(false);

  const total = recipeTotal(
    lines.map(({ food, quantity, unit }) =>
      scaleNutrition({ ...food, basisQuantity: basisIn(food, unit) }, quantity),
    ),
  );

  async function save() {
    const count = parseAmount(servings);
    const weight = parseAmount(cookedWeight);
    const problem = !name.trim()
      ? 'Give the recipe a name.'
      : lines.length === 0
        ? 'Add at least one ingredient.'
        : !count
          ? 'Servings must be above zero.'
          : cookedWeight.trim() && !weight
            ? 'Cooked weight must be above zero, or blank.'
            : null;
    if (problem) return Alert.alert('Check the form', problem);

    setSaving(true);
    try {
      await createRecipe(db, {
        name,
        ingredients: lines.map(({ food, quantity, unit }) => ({ foodId: food.id, quantity, unit })),
        servings: count!,
        cookedWeight: weight ?? undefined,
      });
      router.back();
    } catch (error) {
      setSaving(false);
      Alert.alert('Not saved', error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <Page>
      <Field label="Recipe name" value={name} onChangeText={setName} />
      <Heading>Ingredients</Heading>
      {lines.map((line, index) => (
        <Card key={`${line.food.id}-${index}`}>
          <Muted>{`${line.food.name} · ${line.quantity} ${unitLabel(line.unit)}`}</Muted>
          <Button
            label={`Remove ${line.food.name}`}
            variant="secondary"
            onPress={() => setLines((old) => old.filter((_, i) => i !== index))}
          />
        </Card>
      ))}
      <FoodPicker
        actionLabel="Add ingredient"
        onPick={(food, quantity, unit) => setLines((old) => [...old, { food, quantity, unit }])}
      />
      <Field label="Servings it makes" value={servings} onChangeText={setServings} keyboardType="decimal-pad" />
      <Field label="Cooked weight in g (optional)" value={cookedWeight} onChangeText={setCookedWeight} keyboardType="decimal-pad" />
      <Muted>
        {`Whole recipe: ${total.calories ?? '?'} kcal · ${total.protein ?? '?'} g protein. Do not add cooking oil here if your plan already counts it for the day.`}
      </Muted>
      <Button label="Save recipe" onPress={save} disabled={saving} />
    </Page>
  );
}
