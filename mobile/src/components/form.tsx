import { Pressable, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import colors from '@/constants/colors.json';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
};

const BUTTON = {
  primary: ['bg-accent', 'text-background'],
  secondary: ['bg-elevated border border-border', 'text-primary'],
  danger: ['border border-error', 'text-error'],
} as const;

export function Button({ label, onPress, variant = 'primary', disabled }: ButtonProps) {
  const [box, text] = BUTTON[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.border }}
      className={`min-h-12 items-center justify-center overflow-hidden rounded-xl px-4 py-2 ${box} ${disabled ? 'opacity-40' : ''}`}>
      <Text className={`text-center font-inter-semibold text-sm ${text}`}>{label}</Text>
    </Pressable>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  secure?: boolean;
};

export function Field({ label, secure, ...input }: FieldProps) {
  return (
    <View className="gap-1">
      <Text className="font-inter-medium text-sm text-secondary">{label}</Text>
      <TextInput
        {...input}
        secureTextEntry={secure}
        autoCapitalize={secure ? 'none' : undefined}
        accessibilityLabel={label}
        placeholderTextColor={colors.secondary}
        className="min-h-12 rounded-xl border border-border bg-background px-3 font-inter text-base text-primary"
      />
    </View>
  );
}

type ChipsProps<T extends string> = {
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
};

export function Chips<T extends string>({ options, value, onChange }: ChipsProps<T>) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map(([option, label]) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            className={`min-h-12 min-w-14 items-center justify-center rounded-xl border px-3 ${selected ? 'border-accent bg-elevated' : 'border-border'}`}>
            <Text className={`font-inter-medium text-sm ${selected ? 'text-accent' : 'text-primary'}`}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
