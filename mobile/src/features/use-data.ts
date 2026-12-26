import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Loads from the database when the screen gets focus. `load` must be stable (useCallback). */
export function useData<T>(load: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const [state, setState] = useState<{ data?: T; error?: string }>({});

  const reload = useCallback(async () => {
    try {
      setState({ data: await load(db) });
    } catch (error) {
      setState({ error: message(error) });
    }
  }, [db, load]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  /** Runs a change, reloads, and reports whether it worked. */
  const run = useCallback(
    async (change: (db: SQLiteDatabase) => Promise<unknown>) => {
      try {
        await change(db);
        await reload();
        return true;
      } catch (error) {
        Alert.alert('Not saved', message(error));
        return false;
      }
    },
    [db, reload],
  );

  return { ...state, reload, run };
}
