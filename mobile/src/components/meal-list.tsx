import { Check } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import colors from '@/constants/colors.json';
import { MEALS, unitLabel } from '@/constants/meals';
import type { MealType } from '@/database/seed';
import { sumNutrition, type Nutrition } from '@/features/nutrition/calc';

import { Button } from './form';
import { Macros } from './macros';
import { Card, Heading, Muted } from './ui';

export type MealRow = {
  key: string;
  mealType: MealType;
  name: string;
  quantity: number;
  unit: string;
  nutrition: Nutrition;
  time?: string | null;
  /** Status in words, so it never depends on colour alone. */
  note?: string;
  dimmed?: boolean;
  onPress: () => void;
  eaten?: boolean;
  /** Present when one tap can mark the item eaten or not; shows the tick. */
  onToggle?: () => void;
};

type Props = { rows: MealRow[]; onEatMeal?: (mealType: MealType) => void };

export function MealList({ rows, onEatMeal }: Props) {
  return MEALS.map(([mealType, label]) => {
    const meal = rows.filter((row) => row.mealType === mealType);
    if (meal.length === 0) return null;
    const total = sumNutrition(meal.filter((row) => !row.dimmed).map((row) => row.nutrition));
    const time = meal.find((row) => row.time)?.time;
    const waiting = meal.some((row) => row.onToggle && !row.eaten && !row.dimmed);

    return (
      <Card key={mealType}>
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Heading>{label}</Heading>
            {time ? <Muted>{time}</Muted> : null}
          </View>
          <Text className="font-inter-bold text-base text-primary">{total.calories ?? 0} kcal</Text>
        </View>
        <View className="mt-1">
          <Macros nutrition={total} />
        </View>
        <View className="mt-2 border-t border-border">
          {meal.map((row) => (
            <View key={row.key} className="flex-row items-center gap-1">
              {row.onToggle || row.eaten ? (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${row.name} khaya`}
                  accessibilityState={{ checked: row.eaten, disabled: !row.onToggle }}
                  disabled={!row.onToggle}
                  onPress={row.onToggle}
                  className="h-12 w-12 items-center justify-center">
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full border-2 ${row.eaten ? 'border-accent bg-accent' : 'border-secondary'}`}>
                    {row.eaten ? <Check color={colors.background} size={18} strokeWidth={3} /> : null}
                  </View>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Opens options for this item"
                onPress={row.onPress}
                android_ripple={{ color: colors.border }}
                className="min-h-12 flex-1 justify-center gap-1 py-2">
                <View className="flex-row justify-between gap-3">
                  <Text
                    className={`flex-1 font-inter text-sm ${row.dimmed ? 'text-secondary line-through' : 'text-primary'}`}>
                    {row.name} · {row.quantity} {unitLabel(row.unit)}
                  </Text>
                  <Text className="font-inter-semibold text-sm text-primary">
                    {row.nutrition.calories ?? '?'} kcal
                  </Text>
                </View>
                <Macros nutrition={row.nutrition} />
                {row.note ? (
                  <Text className="font-inter-medium text-xs text-accent">{row.note}</Text>
                ) : null}
              </Pressable>
            </View>
          ))}
        </View>
        {onEatMeal && waiting ? (
          <View className="mt-2">
            <Button label={`${label}: sab khaya`} variant="secondary" onPress={() => onEatMeal(mealType)} />
          </View>
        ) : null}
      </Card>
    );
  });
}
