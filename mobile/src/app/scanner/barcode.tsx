import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, Field } from '@/components/form';
import { Muted, Page } from '@/components/ui';
import { findByBarcode } from '@/database/foods';
import { isBarcode, lookupBarcode } from '@/features/food-search';

export default function BarcodeScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const db = useSQLiteContext();
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const [message, setMessage] = useState('Point the camera at the barcode.');
  // The camera reports the same code many times a second; handle one at a time.
  const handling = useRef(false);

  async function handle(code: string) {
    if (handling.current) return;
    if (!isBarcode(code)) return setMessage('That is not a product barcode.');
    handling.current = true;
    void Haptics.selectionAsync();
    setMessage(`Looking up ${code}…`);
    try {
      const saved = await findByBarcode(db, code);
      if (saved) return router.replace({ pathname: '/food/add', params: { date, foodId: String(saved.id) } });
      const product = await lookupBarcode(code);
      const values = product
        ? Object.fromEntries(Object.entries(product).filter(([, v]) => v !== null).map(([k, v]) => [k, String(v)]))
        : {};
      router.replace({
        pathname: '/food/new',
        params: {
          ...values,
          barcode: code,
          source: product ? 'Open Food Facts' : 'entered by hand',
          note: product ? 'Check these against the packet before saving (values are per 100 g).' : 'This barcode is not in the database. Copy the values from the packet label.',
        },
      });
    } catch {
      setMessage('Could not reach the food database. Check your internet and scan again.');
      handling.current = false;
    }
  }

  return (
    <Page>
      {permission?.granted ? (
        <View className="h-72 overflow-hidden rounded-2xl">
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={({ data }) => void handle(data)}
          />
        </View>
      ) : (
        <Button label="Allow camera to scan" onPress={() => void requestPermission()} />
      )}
      <Muted>{message}</Muted>
      <Field label="Or type the barcode number" value={manual} onChangeText={setManual} keyboardType="number-pad" />
      <Button label="Look up" variant="secondary" disabled={!manual.trim()} onPress={() => { handling.current = false; void handle(manual.trim()); }} />
    </Page>
  );
}
