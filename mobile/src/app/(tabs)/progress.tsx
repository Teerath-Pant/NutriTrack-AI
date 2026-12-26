import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { Chart } from '@/components/charts';
import { Button, Chips, Field } from '@/components/form';
import { Row } from '@/components/stat';
import { Card, Heading, Muted, Screen, Title } from '@/components/ui';
import colors from '@/constants/colors.json';
import { getProfile, updateProfile } from '@/database/repository';
import { deleteWeight, getRange, getWeights, logWeight } from '@/database/tracking';
import { describeSet, listAllExercises, listSets, strengthTrend, TREND_LABEL } from '@/database/workouts';
import type { Db } from '@/database/types';
import { average, dietProgress, KCAL_PER_KG, weeksToTarget, weightStats } from '@/features/progress/stats';
import { useData } from '@/features/use-data';
import { addDays, istDateKey } from '@/utils/date';
import { parseAmount } from '@/utils/input';

type Period = '7' | '30';

const load = async (db: Db, days: number) => {
  const today = istDateKey(new Date());
  const start = await db.getFirstAsync<{ date: string | null }>('SELECT MIN(date) AS date FROM daily_logs');
  const exercises = await Promise.all(
    (await listAllExercises(db)).map(async (exercise) => ({
      ...exercise,
      trend: strengthTrend(await listSets(db, exercise.id)),
    })),
  );
  return {
    days,
    today,
    history: start?.date ? await getRange(db, start.date, today) : [],
    strength: exercises.flatMap(({ id, name, trend }) => (trend ? [{ id, name, ...trend }] : [])),
    profile: await getProfile(db),
    weights: await getWeights(db),
    range: await getRange(db, addDays(today, 1 - days), today),
  };
};

const signed = (value: number | null) => (value === null ? '—' : `${value > 0 ? '+' : ''}${value} kg`);
const whole = (value: number | null) => (value === null ? '—' : String(Math.round(value)));

export default function ProgressScreen() {
  const [period, setPeriod] = useState<Period>('7');
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const days = Number(period);
  const { data, error, run } = useData(useCallback((db: Db) => load(db, days), [days]));

  if (!data || data.days !== days) {
    return <Screen header={<Title>Progress</Title>}><Muted>{error ?? 'Loading…'}</Muted></Screen>;
  }

  const { profile, weights, range, today, history, strength } = data;
  const diet = dietProgress(history, profile, today);
  const stronger = strength.filter((item) => item.trend === 'up').length;
  const stats = weightStats(weights, profile.startingWeightKg, profile.targetWeightKg, today);
  const logged = range.filter((day) => day.intake !== null);
  const avg = (pick: (day: (typeof logged)[number]) => number | null) =>
    average(logged.map(pick).filter((v): v is number => v !== null));
  const deficit = avg((d) => d.balance);
  const weeks = deficit === null ? null : weeksToTarget(stats.current ?? profile.startingWeightKg, profile.targetWeightKg, deficit);
  const gymDays = range.filter((d) => d.dayType === 'gym').length;

  // Recalibration needs a few weeks of both weigh-ins and food logs to mean anything.
  const recent = weights.filter((w) => w.date > addDays(today, -days));
  const spanDays = recent.length > 1 ? (Date.parse(recent[recent.length - 1].date) - Date.parse(recent[0].date)) / 86400000 : 0;
  const intake = avg((d) => d.intake);
  const implied =
    days >= 30 && spanDays >= 21 && logged.length >= 21 && intake !== null
      ? Math.round(intake + ((recent[0].weightKg - recent[recent.length - 1].weightKg) * KCAL_PER_KG) / spanDays)
      : null;

  const label = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;
  const series = (pick: (day: (typeof range)[number]) => number | null) =>
    range.map((day) => ({ label: label(day.date), value: pick(day) }));
  const weightByDate = new Map(weights.map((w) => [w.date, w.weightKg]));
  const amount = parseAmount(weight);

  async function saveWeight() {
    if (!amount || amount < 30 || amount > 300) return Alert.alert('Check the weight', 'Enter your weight in kg.');
    if (await run((db) => logWeight(db, { date: today, weightKg: amount, notes }))) {
      setWeight('');
      setNotes('');
    }
  }

  return (
    <Screen header={<Title>Progress</Title>}>
      <Card>
        <View className="gap-3">
          <Heading>Today&apos;s weight</Heading>
          <Field label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
          <Field label="Notes (optional)" value={notes} onChangeText={setNotes} />
          <Button label="Save weight" onPress={saveWeight} disabled={!amount} />
        </View>
      </Card>

      <Card>
        <Row label="Starting weight" value={`${profile.startingWeightKg} kg`} />
        <Row label="Current weight" value={stats.current === null ? '—' : `${stats.current} kg`} />
        <Row label="Target weight" value={`${profile.targetWeightKg} kg`} />
        <Row label="Total change" value={signed(stats.lost === null ? null : -stats.lost)} />
        <Row label="7-day average" value={stats.sevenDayAverage === null ? '—' : `${stats.sevenDayAverage} kg`} />
        <Row label="This week" value={signed(stats.weekChange)} />
        <Row label="Last 30 days" value={signed(stats.monthChange)} />
        <Row label="Goal completed" value={stats.progressPercent === null ? '—' : `${stats.progressPercent}%`} />
      </Card>

      <Card>
        <Heading>Strength kitni badhi</Heading>
        {strength.length === 0 ? (
          <Muted>Exercise ko do alag din log karoge to yahan fark dikhega.</Muted>
        ) : (
          <>
            <Muted>{`${strength.length} mein se ${stronger} exercise mein strength badhi.`}</Muted>
            {strength.map((item) => (
              <View key={item.id} className="border-t border-border py-2">
                <Row label={item.name} value={TREND_LABEL[item.trend]} />
                <Muted>{`${item.days} din: ${describeSet(item.from)} → ${describeSet(item.to)}`}</Muted>
              </View>
            ))}
          </>
        )}
      </Card>

      <Card>
        <Heading>Diet ab tak</Heading>
        {!diet ? (
          <Muted>Khana tick karte raho. Kal se yahan hisaab dikhega.</Muted>
        ) : (
          <>
            <Muted>{`${label(diet.since)} se ${diet.totalDays} din, jinme ${diet.loggedDays} din khana likha. Aaj isme nahi hai.`}</Muted>
            <Row label="Protein target poora" value={`${diet.proteinDays} / ${diet.loggedDays} din`} />
            <Row label="Calories target ke andar" value={`${diet.calorieDays} / ${diet.loggedDays} din`} />
            <Row label="Shuru ke 7 din (ausat)" value={`${diet.first.kcal} kcal · ${diet.first.protein} g protein`} />
            <Row label="Pichhle 7 din (ausat)" value={`${diet.latest.kcal} kcal · ${diet.latest.protein} g protein`} />
          </>
        )}
      </Card>

      <Chips options={[['7', 'Last 7 days'], ['30', 'Last 30 days']] as const} value={period} onChange={setPeriod} />

      <Card>
        <Heading>{`Report · ${logged.length} of ${days} days logged`}</Heading>
        <View className="mt-2">
          <Row label="Average intake" value={`${whole(intake)} kcal`} />
          <Row label="Average burned (estimate)" value={`${whole(avg((d) => d.burned))} kcal`} />
          <Row label="Average daily deficit" value={`${whole(deficit)} kcal`} />
          <Row label="Total deficit" value={`${logged.length ? Math.round(logged.reduce((t, d) => t + d.balance!, 0)) : '—'} kcal`} />
          <Row label="Average protein" value={`${whole(avg((d) => d.protein))} g`} />
          <Row label="Average weight" value={recent.length ? `${average(recent.map((w) => w.weightKg))!.toFixed(1)} kg` : '—'} />
          <Row label="Gym days" value={`${gymDays}`} />
        </View>
        <Muted>Only days with food marked as eaten are averaged.</Muted>
      </Card>

      <Card>
        <Heading>Forecast</Heading>
        <Muted>
          {deficit === null
            ? 'Log some food to see an estimate.'
            : `About ${((-deficit * 7) / KCAL_PER_KG).toFixed(2)} kg per week. ${weeks ? `Roughly ${weeks} weeks to ${profile.targetWeightKg} kg.` : 'Not moving towards the target at this rate.'}`}
        </Muted>
        <Muted>A rough guide, not a promise: water, salt and glycogen move the scale day to day.</Muted>
        {implied !== null && implied > 1200 && implied < 5000 && (
          <View className="mt-3 gap-2">
            <Muted>{`Your weigh-ins and food logs suggest you burn about ${implied} kcal a day on average.`}</Muted>
            <Button
              label="Use this for my estimates"
              variant="secondary"
              onPress={() =>
                Alert.alert('Update expenditure estimates?', `Gym and rest days are set around ${implied} kcal.`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Update', onPress: () => void run((db) => updateProfile(db, { gymDayKcal: implied + 35, restDayKcal: implied - 215 })) },
                ])
              }
            />
          </View>
        )}
      </Card>

      <Chart title="Body weight" unit="kg" kind="line" color={colors.accent} points={series((d) => weightByDate.get(d.date) ?? null)} />
      <Chart title="Calories eaten" unit="kcal" color={colors.accent} points={series((d) => d.intake)} />
      <Chart title="Estimated burned" unit="kcal" color={colors.secondary} points={series((d) => d.burned)} />
      <Chart title="Daily deficit" unit="kcal" color={colors.accent} points={series((d) => d.balance)} />
      <Chart title="Protein" unit="g" color={colors.protein} points={series((d) => d.protein)} />
      <Chart title="Carbohydrates" unit="g" color={colors.carbs} points={series((d) => d.carbs)} />
      <Chart title="Fat" unit="g" color={colors.fat} points={series((d) => d.fat)} />
      <Chart title="Gym days" unit="(1 = gym)" color={colors.accent} points={series((d) => (d.dayType === 'gym' ? 1 : 0))} />

      {weights.length > 0 && <Heading>Recent weigh-ins</Heading>}
      {weights.slice(-10).reverse().map((entry) => (
        <Card key={entry.date}>
          <Row label={`${entry.date}${entry.notes ? ` · ${entry.notes}` : ''}`} value={`${entry.weightKg} kg`} />
          <Button
            label="Delete"
            variant="danger"
            onPress={() =>
              Alert.alert('Delete this weigh-in?', entry.date, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => void run((db) => deleteWeight(db, entry.date)) },
              ])
            }
          />
        </Card>
      ))}
    </Screen>
  );
}
