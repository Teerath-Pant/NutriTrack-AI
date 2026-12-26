import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import colors from '@/constants/colors.json';
import { addDays, formatIstDate, istDateKey } from '@/utils/date';

import { Heading } from './ui';

export function DateNav({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const today = istDateKey(new Date());
  const atToday = date >= today;
  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous day"
        onPress={() => onChange(addDays(date, -1))}
        className="h-12 w-12 items-center justify-center">
        <ChevronLeft color={colors.primary} size={24} />
      </Pressable>
      <Heading>
        {date === today ? 'Today · ' : ''}
        {formatIstDate(new Date(`${date}T06:00:00Z`))}
      </Heading>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next day"
        accessibilityState={{ disabled: atToday }}
        disabled={atToday}
        onPress={() => onChange(addDays(date, 1))}
        className={`h-12 w-12 items-center justify-center ${atToday ? 'opacity-30' : ''}`}>
        <ChevronRight color={colors.primary} size={24} />
      </Pressable>
    </View>
  );
}
