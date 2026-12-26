import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Field } from '@/components/form';
import { MealList } from '@/components/meal-list';
import { Sheet } from '@/components/sheet';
import { Card, Muted, Screen, Title } from '@/components/ui';
import { unitLabel } from '@/constants/meals';
import { listPlans, moveItem, removeItem, updateItem } from '@/database/plans';
import { getActivePlan, type PlanItem } from '@/database/repository';
import { sumNutrition } from '@/features/nutrition/calc';
import { useData } from '@/features/use-data';
import { istDateKey } from '@/utils/date';
import { parseAmount } from '@/utils/input';

export default function DietScreen() {
  const [selected, setSelected] = useState<PlanItem>();
  const [quantity, setQuantity] = useState('');
  const [time, setTime] = useState('');
  const { data, error, run } = useData(
    useCallback(async (db) => ({
      items: await getActivePlan(db),
      plan: (await listPlans(db)).find((plan) => plan.isActive),
    }), []),
  );

  const items = data?.items ?? [];
  const total = sumNutrition(items.map((item) => item.nutrition));
  const today = () => istDateKey(new Date());
  const amount = parseAmount(quantity);
  const timeOk = time === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

  async function apply(change: Parameters<typeof run>[0]) {
    if (await run(change)) setSelected(undefined);
  }

  return (
    <Screen header={<Title>Mera diet plan</Title>}>
      <Card>
        <Muted>Yeh aapka roz ka plan hai. Aaj kya khaya, woh Aaj tab par tick karo.</Muted>
        <Muted>
          {error ??
            (data
              ? `${data.plan?.name}: ${total.calories ?? 0} kcal · ${total.protein ?? 0} g protein · ${total.carbs ?? 0} g carbs · ${total.fat ?? 0} g fat · ${total.fiber ?? 0} g fiber. Badalne ke liye item dabao.`
              : 'Loading…')}
        </Muted>
      </Card>
      {data?.plan && (
        <Button
          label="+ Plan mein khana jodo"
          onPress={() => router.push({ pathname: '/food/add', params: { planId: String(data.plan!.id), meal: 'breakfast' } })}
        />
      )}
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button label="Purane plan" variant="secondary" onPress={() => router.push('/plans')} />
        </View>
        <View className="flex-1">
          <Button label="Nayi recipe" variant="secondary" onPress={() => router.push('/recipes/new')} />
        </View>
      </View>
      <MealList
        rows={items.map((item) => ({
          key: String(item.id),
          mealType: item.mealType,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          nutrition: item.nutrition,
          time: item.scheduledTime,
          onPress: () => {
            setSelected(item);
            setQuantity(String(item.quantity));
            setTime(item.scheduledTime ?? '');
          },
        }))}
      />

      {selected && (
        <Sheet title={selected.name} onClose={() => setSelected(undefined)}>
          <Field label={`Quantity (${unitLabel(selected.unit)})`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
          <Field label="Meal time, 24-hour HH:MM (optional)" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" />
          {!timeOk && <Muted>Write the time like 08:30.</Muted>}
          <Button
            label="Save to plan"
            disabled={!amount || !timeOk}
            onPress={() => apply((db) => updateItem(db, today(), selected, { quantity: amount!, time: time || null }))}
          />
          <Button label="Move up" variant="secondary" onPress={() => apply((db) => moveItem(db, today(), selected, -1))} />
          <Button label="Move down" variant="secondary" onPress={() => apply((db) => moveItem(db, today(), selected, 1))} />
          <Button
            label="Remove from plan"
            variant="danger"
            onPress={() =>
              Alert.alert(`Remove ${selected.name}?`, 'Past days keep it. You can restore the plan from history.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => void apply((db) => removeItem(db, today(), selected)) },
              ])
            }
          />
        </Sheet>
      )}
    </Screen>
  );
}
