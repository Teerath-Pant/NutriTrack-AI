import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/form';
import { Card, Muted, Title } from '@/components/ui';
import colors from '@/constants/colors.json';
import { undo } from '@/database/day';
import type { Db } from '@/database/types';
import { ask, type Attachment } from '@/features/ai/assistant';
import { getApiKey, send, transcribe } from '@/features/ai/gemini';
import { applyPending, type Pending } from '@/features/ai/tools';
import { useData } from '@/features/use-data';
import { istDateKey } from '@/utils/date';

type Message = { id: number; role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = ['Aaj ek cup chai pi', 'Aaj 2 ki jagah 3 roti khayi', 'Meri diet mein protein kitna hai?', 'Is week kitna deficit raha?'];

const load = async (db: Db) => ({
  hasKey: Boolean(await getApiKey()),
  messages: (await db.getAllAsync<Message>('SELECT id, role, content FROM chat_messages ORDER BY id DESC LIMIT 40')).reverse(),
});

const save = (db: Db, role: Message['role'], content: string) =>
  db.runAsync('INSERT INTO chat_messages (role, content) VALUES (?, ?)', role, content);

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function AssistantScreen() {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [draft, setDraft] = useState('');
  const [image, setImage] = useState<Attachment>();
  const [busy, setBusy] = useState<string>();
  // Shown while the answer is on its way; the saved copy appears when the list reloads.
  const [sending, setSending] = useState<string>();
  const [recording, setRecording] = useState(false);
  const [failed, setFailed] = useState<{ error: string; text: string; image?: Attachment }>();
  const [pending, setPending] = useState<Pending[]>([]);
  const [changes, setChanges] = useState<string[]>([]);
  const { data, run } = useData(useCallback((db: Db) => load(db), []));
  const messages = data?.messages ?? [];

  async function submit(text: string, attachment?: Attachment, isRetry = false) {
    if (busy || !text.trim()) return;
    setBusy('Soch raha hai… 1 minute tak lag sakta hai');
    if (!isRetry) setSending(text);
    setFailed(undefined);
    setDraft('');
    setImage(undefined);
    setChanges([]);
    setPending([]);
    await run(async (db) => {
      const history = messages.map(({ role, content }) => ({ role, content }));
      if (!isRetry) await save(db, 'user', attachment ? `${text} [photo]` : text);
      else history.pop();
      try {
        const reply = await ask({ db, today: istDateKey(new Date()), history, text, attachment, send });
        await save(db, 'assistant', reply.text);
        setChanges(reply.changes);
        setPending(reply.pending);
        if (reply.changes.length) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        setFailed({ error: errorText(error), text, image: attachment });
      }
    });
    setBusy(undefined);
    setSending(undefined);
  }

  async function attach(source: 'camera' | 'gallery') {
    try {
      if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return;
      const pick = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const result = await pick({ mediaTypes: ['images'], quality: 0.4, base64: true });
      const asset = result.assets?.[0];
      if (asset?.base64) setImage({ type: 'image', data: asset.base64, mime_type: asset.mimeType ?? 'image/jpeg' });
    } catch (error) {
      setFailed({ error: errorText(error), text: draft });
    }
  }

  // Recording only runs between these two taps; the words are shown for editing before sending.
  async function toggleVoice() {
    try {
      if (!recording) {
        if (!(await AudioModule.requestRecordingPermissionsAsync()).granted) {
          return setFailed({ error: 'Microphone permission was not given.', text: '' });
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record({ forDuration: 60 });
        setRecording(true);
        return;
      }
      setRecording(false);
      setBusy('Listening back…');
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      if (!recorder.uri) throw new Error('Nothing was recorded.');
      const file = new File(recorder.uri);
      try {
        setDraft(await transcribe({ type: 'audio', data: await file.base64(), mime_type: 'audio/m4a' }));
      } finally {
        file.delete();
      }
    } catch (error) {
      setFailed({ error: errorText(error), text: '' });
    }
    setBusy(undefined);
  }

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        ref={scroll}
        onContentSizeChange={() => scroll.current?.scrollToEnd()}
        contentContainerClassName="gap-3 p-4"
        keyboardShouldPersistTaps="handled">
        <Title>AI Assistant</Title>
        {data && !data.hasKey && (
          <Card>
            <Muted>Add your Gemini API key in Settings → App, AI and reminders. Everything else in the app works without it.</Muted>
          </Card>
        )}
        {messages.length === 0 && SUGGESTIONS.map((s) => <Button key={s} label={s} variant="secondary" onPress={() => setDraft(s)} />)}
        {messages.map((m) => (
          <View
            key={m.id}
            className={`max-w-[88%] rounded-2xl px-4 py-3 ${m.role === 'user' ? 'self-end bg-elevated' : 'self-start border border-border bg-surface'}`}>
            <Text selectable className="font-inter text-base text-primary">{m.content}</Text>
          </View>
        ))}
        {sending && (
          <View className="max-w-[88%] self-end rounded-2xl bg-elevated px-4 py-3">
            <Text className="font-inter text-base text-primary">{sending}</Text>
          </View>
        )}
        {busy && (
          <View accessibilityLiveRegion="polite" className="flex-row items-center gap-2">
            <ActivityIndicator color={colors.accent} />
            <Muted>{busy}</Muted>
          </View>
        )}
        {failed && (
          <Card>
            <Text className="font-inter text-sm text-error">{failed.error}</Text>
            {failed.text ? <Button label="Try again" variant="secondary" onPress={() => submit(failed.text, failed.image, true)} /> : null}
          </Card>
        )}
        {pending.map((item, index) => (
          <Card key={index}>
            <View className="gap-2">
              <Text className="font-inter-medium text-sm text-primary">{item.label}</Text>
              <Button
                label="Confirm"
                onPress={async () => {
                  if (await run((db) => applyPending(db, istDateKey(new Date()), item).then(() => save(db, 'assistant', `Done: ${item.label}`)))) {
                    setPending((old) => old.filter((p) => p !== item));
                  }
                }}
              />
              <Button label="Cancel" variant="secondary" onPress={() => setPending((old) => old.filter((p) => p !== item))} />
            </View>
          </Card>
        ))}
        {changes.length > 0 && (
          <Button
            label={`Undo ${changes.length === 1 ? 'that food change' : `those ${changes.length} food changes`}`}
            variant="secondary"
            onPress={async () => {
              const ok = await run(async (db) => {
                for (const date of [...changes].reverse()) await undo(db, date);
                await save(db, 'assistant', 'Undone.');
              });
              if (ok) setChanges([]);
            }}
          />
        )}
      </ScrollView>

      <View className="gap-2 border-t border-border bg-surface p-3">
        {image && <Button label="Photo attached · Remove" variant="secondary" onPress={() => setImage(undefined)} />}
        <View className="flex-row gap-2">
          <View className="flex-1"><Button label="Camera" variant="secondary" onPress={() => attach('camera')} disabled={Boolean(busy)} /></View>
          <View className="flex-1"><Button label="Gallery" variant="secondary" onPress={() => attach('gallery')} disabled={Boolean(busy)} /></View>
          <View className="flex-1"><Button label={recording ? 'Stop' : 'Voice'} variant={recording ? 'danger' : 'secondary'} onPress={toggleVoice} disabled={Boolean(busy)} /></View>
        </View>
        <View className="flex-row items-end gap-2">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            accessibilityLabel="Message"
            placeholder="Aaj kya khaya?"
            placeholderTextColor={colors.secondary}
            className="max-h-28 min-h-12 flex-1 rounded-xl border border-border bg-background px-3 py-2 font-inter text-base text-primary"
          />
          <Button label="Send" disabled={Boolean(busy) || recording || !(draft.trim() || image)} onPress={() => submit(draft.trim() || 'What is in this photo?', image)} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
