import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';


import { Button, Chips, Field } from '@/components/form';
import { Heading, Muted, Page } from '@/components/ui';
import { unitLabel } from '@/constants/meals';
import { createFood } from '@/database/foods';
import { parseAmount, parseNutrient } from '@/utils/input';

const BASIS_UNITS = ['g', 'ml', 'piece', 'cup', 'serving', 'packet'] as const;
const EXTRA_UNITS = ['none', 'piece', 'cup', 'tbsp', 'tsp', 'serving', 'packet'] as const;
const NUTRIENTS = [
  ['calories', 'Calories (kcal)'],
  ['protein', 'Protein (g)'],
  ['carbs', 'Carbohydrates (g)'],
  ['fat', 'Fat (g)'],
  ['fiber', 'Fiber (g)'],
] as const;

export default function NewFoodScreen() {
  const db = useSQLiteContext();
  // A barcode or label scan arrives here with values to check.
  const scanned = useLocalSearchParams<Record<string, string>>();
  const [name, setName] = useState(scanned.name ?? '');
  const [basisQuantity, setBasisQuantity] = useState(scanned.basisQuantity ?? '100');
  const [basisUnit, setBasisUnit] = useState<(typeof BASIS_UNITS)[number]>(
    BASIS_UNITS.find((unit) => unit === scanned.basisUnit) ?? 'g',
  );
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(NUTRIENTS.flatMap(([key]) => (scanned[key] ? [[key, scanned[key]]] : []))),
  );
  const [extraUnit, setExtraUnit] = useState<(typeof EXTRA_UNITS)[number]>('none');
  const [extraAmount, setExtraAmount] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    const quantity = parseAmount(basisQuantity);
    const [calories, protein, carbs, fat, fiber] = NUTRIENTS.map(([key]) => parseNutrient(values[key] ?? ''));
    const amount = parseAmount(extraAmount);
    const useExtra = extraUnit !== 'none' && extraUnit !== basisUnit;
    const problem = !name.trim()
      ? 'Give the food a name.'
      : !quantity
        ? 'The reference quantity must be above zero.'
        : calories == null
          ? 'Calories are required.'
          : protein === undefined || carbs === undefined || fat === undefined || fiber === undefined
            ? 'Nutrients must be numbers, or blank if unknown.'
            : useExtra && !amount
              ? `Say how much one ${extraUnit} is.`
              : null;
    if (problem) return Alert.alert('Check the form', problem);

    setSaving(true);
    try {
      await createFood(db, {
        name,
        basisQuantity: quantity!,
        basisUnit,
        nutrition: { calories: calories!, protein: protein!, carbs: carbs!, fat: fat!, fiber: fiber! },
        extraUnit: useExtra ? { unit: extraUnit, amount: amount! } : undefined,
        barcode: scanned.barcode,
        source: scanned.source,
        // Saving this form is the user's confirmation of scanned values.
        verificationStatus: scanned.source ? 'checked by you' : 'estimate',
      });
      router.back();
    } catch (error) {
      setSaving(false);
      Alert.alert('Not saved', error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <Page>
      {scanned.note ? <Muted>{scanned.note}</Muted> : null}
      <Field label="Name" value={name} onChangeText={setName} />
      <Heading>Values are for</Heading>
      <Field label="Quantity" value={basisQuantity} onChangeText={setBasisQuantity} keyboardType="decimal-pad" />
      <Chips options={BASIS_UNITS.map((u) => [u, unitLabel(u)] as const)} value={basisUnit} onChange={setBasisUnit} />
      {NUTRIENTS.map(([key, label]) => (
        <Field
          key={key}
          label={label}
          value={values[key] ?? ''}
          onChangeText={(text) => setValues((old) => ({ ...old, [key]: text }))}
          keyboardType="decimal-pad"
        />
      ))}
      <Muted>Leave a nutrient blank if you do not know it. Blank is stored as unknown, not zero.</Muted>
      <Heading>Another way to measure it (optional)</Heading>
      <Chips options={EXTRA_UNITS.map((u) => [u, unitLabel(u)] as const)} value={extraUnit} onChange={setExtraUnit} />
      {extraUnit !== 'none' && extraUnit !== basisUnit && (
        <Field
          label={`1 ${unitLabel(extraUnit)} is how many ${unitLabel(basisUnit)}?`}
          value={extraAmount}
          onChangeText={setExtraAmount}
          keyboardType="decimal-pad"
        />
      )}
      <Button label="Save food" onPress={save} disabled={saving} />
    </Page>
  );
}
