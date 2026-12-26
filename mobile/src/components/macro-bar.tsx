import { Text, View } from 'react-native';

type Props = { label: string; consumed: number; target: number; color: string; unit?: string };

export function MacroBar({ label, consumed, target, color, unit = 'g' }: Props) {
  const percent = target > 0 ? Math.min((consumed / target) * 100, 100) : 0;
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text className="font-inter-medium text-sm text-primary">{label}</Text>
        <Text className="font-inter text-sm text-secondary">
          {consumed} / {target} {unit}
        </Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-elevated">
        <View className="h-2 rounded-full" style={{ width: `${percent}%`, backgroundColor: color }} />
      </View>
    </View>
  );
}
