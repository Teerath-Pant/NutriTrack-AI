import { Text, View } from 'react-native';

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center gap-1">
      <Text className="font-inter-bold text-lg text-primary">{value}</Text>
      <Text className="text-center font-inter text-xs text-secondary">{label}</Text>
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-3 py-1.5">
      <Text className="flex-1 font-inter text-sm text-secondary">{label}</Text>
      <Text className="font-inter-medium text-sm text-primary">{value}</Text>
    </View>
  );
}
