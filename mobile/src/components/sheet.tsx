import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Heading } from './ui';

type Props = PropsWithChildren<{ title: string; onClose: () => void }>;

/** Bottom sheet. Closes on backdrop tap and on the Android back button. */
export function Sheet({ title, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
        <Pressable accessibilityLabel="Close" className="flex-1 bg-black/60" onPress={onClose} />
        <ScrollView
          className="max-h-[80%] grow-0 rounded-t-3xl border-t border-border bg-surface"
          contentContainerClassName="gap-3 p-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          keyboardShouldPersistTaps="handled">
          <Heading>{title}</Heading>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
