import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';

import { Button, Field } from '@/components/form';
import { isLockOn, setLockOn } from '@/components/lock-gate';
import { Card, Heading, Muted, Page } from '@/components/ui';
import colors from '@/constants/colors.json';
import { getApiKey, getModel, setApiKey, setModel } from '@/features/ai/gemini';
import { applyReminders, CATEGORIES, isTime, loadReminders, type Reminders } from '@/features/reminders/reminders';

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (on: boolean) => void }) {
  return (
    <View className="min-h-12 flex-row items-center justify-between gap-3">
      <Text className="flex-1 font-inter text-sm text-primary">{label}</Text>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.border }} />
    </View>
  );
}

export default function PreferencesScreen() {
  const [key, setKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [model, setModelText] = useState('');
  const [lock, setLock] = useState(false);
  const [reminders, setReminders] = useState<Reminders>();

  useEffect(() => {
    void (async () => {
      setHasKey(Boolean(await getApiKey()));
      setModelText(await getModel());
      setLock(await isLockOn());
      setReminders(await loadReminders());
    })();
  }, []);

  async function toggleLock(on: boolean) {
    if (on) {
      if (!(await LocalAuthentication.isEnrolledAsync())) return Alert.alert('Set up a fingerprint or screen lock in Android first.');
      if (!(await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on app lock' })).success) return;
    }
    await setLockOn(on);
    setLock(on);
  }

  async function saveReminders() {
    if (!reminders) return;
    if (Object.values(reminders).some((r) => !isTime(r.time))) return Alert.alert('Write times like 08:30.');
    Alert.alert((await applyReminders(reminders)) ? 'Reminders saved' : 'Allow notifications for NutriTrack in Android settings.');
  }

  return (
    <Page>
      <Heading>AI assistant (Google Gemini)</Heading>
      <Muted>
        {hasKey ? 'A key is saved in this phone’s encrypted storage.' : 'No key saved. Get a free one at aistudio.google.com/apikey.'}
      </Muted>
      <Field label={hasKey ? 'Replace API key' : 'API key'} value={key} onChangeText={setKey} secure />
      <Field label="Model" value={model} onChangeText={setModelText} />
      <Button
        label="Save AI settings"
        onPress={async () => {
          if (key.trim()) {
            await setApiKey(key);
            setKey('');
            setHasKey(true);
          }
          await setModel(model);
          Alert.alert('Saved');
        }}
      />
      {hasKey && (
        <Button label="Remove key" variant="danger" onPress={async () => { await setApiKey(''); setHasKey(false); }} />
      )}
      <Muted>On the free tier, Google may use what you send (messages, photos, voice) to improve its products, and people may review it.</Muted>

      <Heading>Security</Heading>
      <Card>
        <Toggle label="Lock the app with fingerprint or screen lock" value={lock} onChange={toggleLock} />
      </Card>

      <Heading>Reminders</Heading>
      {reminders &&
        CATEGORIES.map(([id, label]) => (
          <Card key={id}>
            <Toggle label={label} value={reminders[id].on} onChange={(on) => setReminders({ ...reminders, [id]: { ...reminders[id], on } })} />
            {reminders[id].on && (
              <Field label={`${label} time (HH:MM)`} value={reminders[id].time} keyboardType="numbers-and-punctuation" onChangeText={(time) => setReminders({ ...reminders, [id]: { ...reminders[id], time } })} />
            )}
          </Card>
        ))}
      <Button label="Save reminders" onPress={saveReminders} disabled={!reminders} />

      <Heading>Data</Heading>
      <Button label="Backup, export and delete" variant="secondary" onPress={() => router.push('/data')} />
    </Page>
  );
}
