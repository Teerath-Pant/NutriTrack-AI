import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import colors from '@/constants/colors.json';
import { AutoBackup } from '@/components/auto-backup';
import { LockGate } from '@/components/lock-gate';
import { migrate } from '@/database/migrations';
import '@/global.css';

void SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    border: colors.border,
    primary: colors.accent,
    text: colors.primary,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={theme}>
      <SQLiteProvider databaseName="nutritrack.db" onInit={migrate}>
        <StatusBar style="light" />
        <AutoBackup />
        <LockGate>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="plans" options={{ title: 'Plans & history' }} />
          <Stack.Screen name="food/add" options={{ title: 'Add food' }} />
          <Stack.Screen name="food/new" options={{ title: 'New food' }} />
          <Stack.Screen name="recipes/new" options={{ title: 'New recipe' }} />
          <Stack.Screen name="preferences" options={{ title: 'App, AI and reminders' }} />
          <Stack.Screen name="data" options={{ title: 'Your data' }} />
          <Stack.Screen name="workout/index" options={{ title: 'Weight training' }} />
          <Stack.Screen name="workout/[id]" options={{ title: 'Exercise' }} />
          <Stack.Screen name="scanner/barcode" options={{ title: 'Scan barcode' }} />
          <Stack.Screen name="scanner/label" options={{ title: 'Scan label' }} />
        </Stack>
        </LockGate>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
