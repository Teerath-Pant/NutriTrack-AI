import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { autoBackup } from '@/features/backup/auto';

/** Saves when the app opens and each time it is left. */
export function AutoBackup() {
  const db = useSQLiteContext();
  useEffect(() => {
    void autoBackup(db);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'background') void autoBackup(db);
    });
    return () => listener.remove();
  }, [db]);
  return null;
}
