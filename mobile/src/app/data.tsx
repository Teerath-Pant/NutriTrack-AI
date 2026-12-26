import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/components/form';
import { Card, Heading, Muted, Page } from '@/components/ui';
import { exportData, foodLogCsv, importData, wipeData } from '@/database/backup';
import { autoBackup, backupStatus, chooseBackupFolder, stopAutoBackup, type BackupStatus } from '@/features/backup/auto';
import { formatIstDate, istDateKey } from '@/utils/date';

export default function DataScreen() {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState<BackupStatus>();

  useEffect(() => {
    void backupStatus().then(setAuto);
  }, []);

  async function choose() {
    await chooseBackupFolder();
    await autoBackup(db);
    setAuto(await backupStatus());
  }

  async function guard(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      Alert.alert('That did not work', error instanceof Error ? error.message : String(error));
    }
    setBusy(false);
  }

  async function share(name: string, content: string, mimeType: string) {
    const file = new File(Paths.cache, name);
    await file.write(content);
    await Sharing.shareAsync(file.uri, { mimeType });
  }

  async function restore() {
    const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
    const asset = picked.assets?.[0];
    if (!asset) return;
    const json = await new File(asset.uri).text();
    Alert.alert('Replace all data?', 'Everything in the app now will be replaced by this backup.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace', style: 'destructive', onPress: () => void guard(async () => { await importData(db, json); Alert.alert('Restored'); }) },
    ]);
  }

  const confirmWipe = () =>
    Alert.alert('Delete all data?', 'This cannot be undone. Back up first if you may want it again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: () => void guard(async () => { await wipeData(db); Alert.alert('Deleted'); }) },
    ]);

  return (
    <Page>
      <Muted>Data sirf is phone mein hai. Backup file app ke bahar rakho. File encrypted nahi hai.</Muted>
      <Card>
        <Heading>{auto?.folder ? 'Automatic backup: chalu' : 'Automatic backup: band'}</Heading>
        <Muted>Ek folder chuno (jaise Documents mein naya folder NutriTrack). App khulte aur band hote waqt wahan backup likhega; 7 din ki files rahengi.</Muted>
        {auto?.folder && auto.at ? <Muted>{`Aakhri backup: ${formatIstDate(new Date(auto.at))}`}</Muted> : null}
        {auto?.folder && auto.error ? <Muted>{`Backup nahi bana: ${auto.error}. Folder dobara chuno.`}</Muted> : null}
      </Card>
      <Button label={auto?.folder ? 'Backup folder badlo' : 'Backup folder chuno'} disabled={busy} onPress={() => guard(choose)} />
      {auto?.folder && (
        <Button label="Automatic backup band karo" variant="secondary" onPress={async () => { await stopAutoBackup(); setAuto(await backupStatus()); }} />
      )}
      <Button label="Abhi backup bhejo (Drive / WhatsApp)" variant="secondary" disabled={busy} onPress={() => guard(async () => share(`nutritrack-backup-${istDateKey(new Date())}.json`, await exportData(db), 'application/json'))} />
      <Button label="Export food log (CSV)" variant="secondary" disabled={busy} onPress={() => guard(async () => share(`nutritrack-food-${istDateKey(new Date())}.csv`, await foodLogCsv(db), 'text/csv'))} />
      <Button label="Backup se wapas lao" variant="secondary" disabled={busy} onPress={() => guard(restore)} />
      <Button label="Delete all data" variant="danger" disabled={busy} onPress={confirmWipe} />
    </Page>
  );
}
