import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ScreenProps = PropsWithChildren<{ header?: ReactNode; footer?: ReactNode; onRefresh?: () => Promise<unknown> }>;

export function Screen({ children, header, footer, onRefresh }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerClassName="gap-4 px-4 pb-8 pt-3"
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined}>
        {header}
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

/** A screen under a native header, which already handles the top inset. */
export function Page({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-4 p-4"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {children}
    </ScrollView>
  );
}

export function Card({ children }: PropsWithChildren) {
  return <View className="rounded-2xl border border-border bg-surface p-4">{children}</View>;
}

export function Title({ children }: PropsWithChildren) {
  return <Text className="font-inter-bold text-2xl text-primary">{children}</Text>;
}

export function Heading({ children }: PropsWithChildren) {
  return <Text className="font-inter-semibold text-base text-primary">{children}</Text>;
}

export function Muted({ children }: PropsWithChildren) {
  return <Text className="font-inter text-sm text-secondary">{children}</Text>;
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <Screen header={<Title>{title}</Title>}>
      <Card>
        <Muted>{message}</Muted>
      </Card>
    </Screen>
  );
}
