import { Text, View } from 'react-native';

import type { Nutrition } from '@/features/nutrition/calc';

const MACROS = [
  ['protein', 'Protein', 'text-protein'],
  ['carbs', 'Carbs', 'text-carbs'],
  ['fat', 'Fat', 'text-fat'],
  ['fiber', 'Fiber', 'text-fiber'],
] as const;

/** Each value is named, so it does not rely on colour. "?" means unknown. */
export function Macros({ nutrition }: { nutrition: Nutrition }) {
  return (
    <View className="flex-row flex-wrap gap-x-3">
      {MACROS.map(([key, label, color]) => (
        <Text key={key} className={`font-inter text-xs ${color}`}>
          {label} {nutrition[key] === null ? '?' : `${nutrition[key]} g`}
        </Text>
      ))}
    </View>
  );
}
