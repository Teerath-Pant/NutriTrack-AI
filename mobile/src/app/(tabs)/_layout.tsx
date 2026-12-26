import { NativeTabs } from 'expo-router/native-tabs';

import colors from '@/constants/colors.json';

const TABS = [
  { name: 'index', label: 'Aaj', icon: 'home' },
  { name: 'diet', label: 'Plan', icon: 'restaurant' },
  { name: 'assistant', label: 'AI', icon: 'auto_awesome' },
  { name: 'activity', label: 'Gym', icon: 'fitness_center' },
  { name: 'progress', label: 'Progress', icon: 'show_chart' },
] as const;

export default function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      indicatorColor={colors.elevated}
      iconColor={{ default: colors.secondary, selected: colors.accent }}
      labelStyle={{ default: { color: colors.secondary }, selected: { color: colors.primary } }}
      labelVisibilityMode="labeled">
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md={tab.icon} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
