import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Field } from '@/components/form';
import { Card, Heading, Muted, Page } from '@/components/ui';
import { activatePlan, duplicatePlan, listPlans, listVersions, restoreVersion } from '@/database/plans';
import { useData } from '@/features/use-data';
import { formatIstDate, istDateKey } from '@/utils/date';

export default function PlansScreen() {
  const [name, setName] = useState('');
  const { data, error, run } = useData(
    useCallback(async (db) => {
      const plans = await listPlans(db);
      const active = plans.find((plan) => plan.isActive);
      return { plans, active, versions: active ? await listVersions(db, active.id) : [] };
    }, []),
  );
  if (!data) return <Page><Muted>{error ?? 'Loading…'}</Muted></Page>;
  const { plans, active, versions } = data;
  const today = () => istDateKey(new Date());

  return (
    <Page>
      {plans.map((plan) => (
        <Card key={plan.id}>
          <View className="gap-3">
            <Heading>{plan.name}</Heading>
            {plan.isActive ? (
              <Muted>Active plan</Muted>
            ) : (
              <Button label={`Use ${plan.name}`} onPress={() => run((db) => activatePlan(db, today(), plan.id))} />
            )}
          </View>
        </Card>
      ))}
      {active && (
        <Card>
          <View className="gap-3">
            <Field label="Name for a copy of the active plan" value={name} onChangeText={setName} />
            <Button
              label="Duplicate plan"
              variant="secondary"
              disabled={!name.trim()}
              onPress={async () => {
                if (await run((db) => duplicatePlan(db, active.id, name))) setName('');
              }}
            />
          </View>
        </Card>
      )}
      <Heading>History of the active plan</Heading>
      {versions.length === 0 && <Muted>No changes yet. Each edit saves the previous version here.</Muted>}
      {versions.map((item) => {
        const when = formatIstDate(new Date(`${item.createdAt.replace(' ', 'T')}Z`));
        return (
          <Button
            key={item.id}
            variant="secondary"
            label={`Restore version ${item.version} (${when})`}
            onPress={() =>
              Alert.alert(`Restore version ${item.version}?`, 'The current plan is kept in history.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Restore', onPress: () => void run((db) => restoreVersion(db, today(), active!.id, item.id)) },
              ])
            }
          />
        );
      })}
    </Page>
  );
}
