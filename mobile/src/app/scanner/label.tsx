import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '@/components/form';
import { Muted, Page } from '@/components/ui';
import colors from '@/constants/colors.json';
import { readLabel } from '@/features/ai/gemini';

export default function LabelScreen() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Photograph the nutrition table. You can crop before it is read.');

  async function scan(source: 'camera' | 'gallery') {
    try {
      if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        return setMessage('Camera permission was not given. You can pick a photo from the gallery.');
      }
      const pick = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const result = await pick({ mediaTypes: ['images'], allowsEditing: true, quality: 0.6, base64: true });
      const asset = result.assets?.[0];
      if (!asset?.base64) return;
      setBusy(true);
      try {
        const label = await readLabel({ type: 'image', data: asset.base64, mime_type: asset.mimeType ?? 'image/jpeg' });
        router.replace({
          pathname: '/food/new',
          params: {
            ...Object.fromEntries(Object.entries(label).map(([k, v]) => [k, String(v)])),
            source: 'nutrition label photo',
            note: 'Read from your photo by AI. Check every number against the packet before saving.',
          },
        });
      } finally {
        // The temporary copy is not needed once read.
        const file = new File(asset.uri);
        if (file.exists) file.delete();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
    setBusy(false);
  }

  return (
    <Page>
      <Muted>{message}</Muted>
      {busy && <ActivityIndicator color={colors.accent} />}
      <Button label="Take photo" disabled={busy} onPress={() => scan('camera')} />
      <Button label="Choose from gallery" variant="secondary" disabled={busy} onPress={() => scan('gallery')} />
    </Page>
  );
}
