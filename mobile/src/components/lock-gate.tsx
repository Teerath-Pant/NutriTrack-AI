import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, View } from 'react-native';

import { Button } from './form';
import { Muted, Title } from './ui';

// Short trips to the camera or gallery should not lock the app.
const RELOCK_AFTER_MS = 60_000;

export const isLockOn = async () => (await SecureStore.getItemAsync('app_lock')) === 'on';
export const setLockOn = (on: boolean) => SecureStore.setItemAsync('app_lock', on ? 'on' : 'off');

/** A local screen lock. It does not encrypt the stored data. */
export function LockGate({ children }: PropsWithChildren) {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>('checking');
  const leftAt = useRef<number | null>(null);

  const unlock = useCallback(async () => {
    if (!(await isLockOn())) return setState('open');
    setState('locked');
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock NutriTrack' });
    if (result.success) setState('open');
  }, []);

  useEffect(() => {
    // Reading the lock setting from the device is the external system being synced here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void unlock();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background') leftAt.current = Date.now();
      if (next === 'active' && leftAt.current && Date.now() - leftAt.current > RELOCK_AFTER_MS) void unlock();
      if (next === 'active') leftAt.current = null;
    });
    return () => subscription.remove();
  }, [unlock]);

  if (state === 'open') return children;
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background p-8">
      {state === 'locked' && (
        <>
          <Title>NutriTrack is locked</Title>
          <Muted>Use your fingerprint or screen lock.</Muted>
          <Button label="Unlock" onPress={() => void unlock()} />
        </>
      )}
    </View>
  );
}
