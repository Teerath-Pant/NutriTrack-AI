import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import colors from '@/constants/colors.json';
import { unitLabel } from '@/constants/meals';
import { basisIn, searchFoods, type Food } from '@/database/foods';
import { scaleNutrition } from '@/features/nutrition/calc';
import { useData } from '@/features/use-data';
import { parseAmount } from '@/utils/input';

import { Button, Chips, Field } from './form';
import { Macros } from './macros';
import { Card, Heading, Muted } from './ui';

type Props = {
  actionLabel: string;
  onPick: (food: Food, quantity: number, unit: string) => void;
  initial?: Food;
};

export function FoodPicker({ actionLabel, onPick, initial }: Props) {
  const [query, setQuery] = useState('');
  const [food, setFood] = useState<Food | undefined>(initial);
  const [quantity, setQuantity] = useState(initial ? `${initial.basisQuantity}` : '');
  const [unit, setUnit] = useState(initial?.basisUnit ?? '');
  const { data: foods, error } = useData(useCallback((db) => searchFoods(db, query), [query]));

  const amount = parseAmount(quantity);
  const preview =
    food && amount ? scaleNutrition({ ...food, basisQuantity: basisIn(food, unit) }, amount) : null;

  if (food) {
    return (
      <Card>
        <View className="gap-3">
          <Heading>{food.name}</Heading>
          <Field label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
          <Chips
            options={food.units.map((option) => [option, unitLabel(option)] as const)}
            value={unit}
            onChange={setUnit}
          />
          <Muted>
            {preview
              ? `${preview.calories ?? '?'} kcal (${food.verificationStatus})`
              : 'Enter a quantity above zero.'}
          </Muted>
          {preview && <Macros nutrition={preview} />}
          <Button
            label={actionLabel}
            disabled={!amount}
            onPress={() => {
              onPick(food, amount!, unit);
              setFood(undefined);
            }}
          />
          <Button label="Choose another food" variant="secondary" onPress={() => setFood(undefined)} />
        </View>
      </Card>
    );
  }

  return (
    <View className="gap-3">
      <Field label="Search food" value={query} onChangeText={setQuery} placeholder="roti, chai, paneer" />
      {error ? <Muted>{error}</Muted> : null}
      {foods?.length === 0 ? <Muted>No saved food matches. Create it below.</Muted> : null}
      {foods?.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          android_ripple={{ color: colors.border }}
          onPress={() => {
            setFood(item);
            setUnit(item.basisUnit);
            setQuantity(`${item.basisQuantity}`);
          }}
          className="min-h-12 justify-center rounded-xl border border-border bg-surface px-3 py-2">
          <Text className="font-inter-medium text-sm text-primary">{item.name}</Text>
          <Text className="font-inter text-xs text-secondary">
            {item.calories ?? '?'} kcal per {item.basisQuantity} {unitLabel(item.basisUnit)}
          </Text>
          <Macros nutrition={item} />
        </Pressable>
      ))}
    </View>
  );
}
