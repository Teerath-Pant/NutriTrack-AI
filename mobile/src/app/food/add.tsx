import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { FoodPicker } from '@/components/food-picker';
import { Button, Chips } from '@/components/form';
import { Muted, Page } from '@/components/ui';
import { MEALS } from '@/constants/meals';
import { addFood, replaceEntry } from '@/database/day';
import { getFood, type Food } from '@/database/foods';
import { addPlanItem } from '@/database/plans';
import type { MealType } from '@/database/seed';
import type { Db } from '@/database/types';
import { useData } from '@/features/use-data';
import { istDateKey } from '@/utils/date';

type Params = {
  date?: string;
  planId?: string;
  replaceId?: string;
  replacePlanItemId?: string;
  meal?: MealType;
  foodId?: string;
};

/** Adds food to a day or to a plan, or swaps it in for another item. */
export default function AddFoodScreen() {
  const params = useLocalSearchParams<Params>();
  const db = useSQLiteContext();
  const [meal, setMeal] = useState<MealType>(params.meal ?? 'extra');
  // One id per visit, so a double tap cannot log the same thing twice.
  const [requestId] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [saving, setSaving] = useState(false);
  const replacing = Boolean(params.replaceId || params.replacePlanItemId);
  const date = params.date ?? istDateKey(new Date());
  const foodId = Number(params.foodId) || 0;
  const scanned = useData(useCallback(async (d: Db) => (foodId ? await getFood(d, foodId) : null), [foodId]));

  async function pick(food: Food, quantity: number, unit: string) {
    if (saving) return;
    setSaving(true);
    const choice = { foodId: food.id, quantity, unit, mealType: meal };
    try {
      if (params.planId) {
        await addPlanItem(db, date, Number(params.planId), choice);
      } else if (replacing) {
        const ref = {
          id: params.replaceId ? Number(params.replaceId) : null,
          planItemId: params.replacePlanItemId ? Number(params.replacePlanItemId) : null,
        };
        await replaceEntry(db, date, ref, { ...choice, requestId });
      } else {
        await addFood(db, date, { ...choice, requestId });
      }
      router.back();
    } catch (error) {
      setSaving(false);
      Alert.alert('Not saved', error instanceof Error ? error.message : String(error));
    }
  }

  const title = params.planId ? 'Add to diet plan' : replacing ? 'Replace food' : 'Add food';

  return (
    <Page>
      <Stack.Screen options={{ title }} />
      {!replacing && (
        <>
          <Muted>Pehle meal chuno, phir khana search karo.</Muted>
          <Chips options={MEALS} value={meal} onChange={setMeal} />
        </>
      )}
      {!replacing && !params.planId && !foodId && (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button label="Barcode scan" variant="secondary" onPress={() => router.push({ pathname: '/scanner/barcode', params: { date } })} />
          </View>
          <View className="flex-1">
            <Button label="Label scan" variant="secondary" onPress={() => router.push('/scanner/label')} />
          </View>
        </View>
      )}
      {(!foodId || scanned.data) && <FoodPicker actionLabel={title} onPick={pick} initial={scanned.data ?? undefined} />}
      <Button label="List mein nahi hai? Naya khana banao" variant="secondary" onPress={() => router.push('/food/new')} />
    </Page>
  );
}
