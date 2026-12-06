import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import type {AppTheme} from '../ui/theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  theme: AppTheme;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Chip({
  label,
  selected = false,
  theme,
  onPress,
  accessibilityLabel,
}: ChipProps): React.JSX.Element {
  const content = (
    <Text
      style={[styles.label, {color: selected ? theme.primaryText : theme.text}]}
    >
      {label}
    </Text>
  );

  if (!onPress) {
    return (
      <Pressable
        accessibilityRole="text"
        style={[
          styles.chip,
          {
            backgroundColor: selected ? theme.primary : theme.surfaceMuted,
            borderColor: selected ? theme.primary : theme.border,
          },
        ]}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{checked: selected}}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? theme.primary : theme.surface,
          borderColor: selected ? theme.primary : theme.border,
        },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
    minHeight: 34,
    paddingHorizontal: 13,
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
