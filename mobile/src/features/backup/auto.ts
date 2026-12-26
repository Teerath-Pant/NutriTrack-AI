import { Directory } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

import { exportData } from '@/database/backup';
import type { Db } from '@/database/types';
import { istDateKey } from '@/utils/date';

const KEEP = 7;

type Entry = { uri: string; write: (content: string) => unknown; delete: () => unknown };
export type Folder = {
  list: () => object[];
  createFile: (name: string, mimeType: string) => Omit<Entry, 'delete'>;
};

const nameOf = (entry: object) => decodeURIComponent((entry as Entry).uri).replace(/\/$/, '').split('/').pop()!;

/**
 * One file per day. The install id keeps a fresh install, which has no data yet,
 * from writing over the files of the one before it.
 */
export async function writeBackup(folder: Folder, install: string, date: string, content: string) {
  const prefix = `nutritrack-${install}-`;
  const name = `${prefix}${date}.json`;
  const mine = () => (folder.list() as Entry[]).filter((entry) => nameOf(entry).startsWith(prefix));

  for (const entry of mine().filter((e) => nameOf(e) === name)) await entry.delete();
  await folder.createFile(name, 'application/json').write(content);

  const old = mine().sort((a, b) => nameOf(a).localeCompare(nameOf(b))).slice(0, -KEEP);
  for (const entry of old) await entry.delete();
}

export type BackupStatus = { folder: boolean; at: string | null; error: string | null };

export async function backupStatus(): Promise<BackupStatus> {
  return {
    folder: Boolean(await SecureStore.getItemAsync('backup_dir')),
    at: await SecureStore.getItemAsync('backup_at'),
    error: await SecureStore.getItemAsync('backup_error'),
  };
}

export async function chooseBackupFolder(): Promise<void> {
  const folder = await Directory.pickDirectoryAsync();
  await SecureStore.setItemAsync('backup_dir', folder.uri);
}

export const stopAutoBackup = () => SecureStore.deleteItemAsync('backup_dir');

let queue: Promise<void> = Promise.resolve();

/** Does nothing until a folder is chosen. A failure is kept for the data screen to show. */
export function autoBackup(db: Db): Promise<void> {
  queue = queue.then(async () => {
    try {
      const uri = await SecureStore.getItemAsync('backup_dir');
      if (!uri) return;
      let install = await SecureStore.getItemAsync('install_id');
      if (!install) {
        install = Math.random().toString(36).slice(2, 8);
        await SecureStore.setItemAsync('install_id', install);
      }
      const now = new Date();
      await writeBackup(new Directory(uri) as unknown as Folder, install, istDateKey(now), await exportData(db));
      await SecureStore.setItemAsync('backup_at', now.toISOString());
      await SecureStore.deleteItemAsync('backup_error');
    } catch (error) {
      await SecureStore.setItemAsync('backup_error', error instanceof Error ? error.message : String(error));
    }
  });
  return queue;
}
