import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useAppTheme} from '../ui/theme';

interface RangeScaleProps {
  label: string;
  value: number | null;
  maximum?: number;
  unit?: string;
}

export function RangeScale({
  label,
  value,
  maximum = 5,
  unit,
}: RangeScaleProps): React.JSX.Element {
  const theme = useAppTheme();
  const ratio = value === null ? 0 : Math.min(1, Math.max(0, value / maximum));
  const formatted =
    value === null ? 'No data' : `${value}${unit ? ` ${unit}` : ''}`;

  return (
    <View
      accessibilityLabel={`${label}: ${formatted}`}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: maximum,
        now: value ?? 0,
      }}
      style={styles.row}
    >
      <View style={styles.labels}>
        <Text style={[styles.label, {color: theme.text}]}>{label}</Text>
        <Text style={[styles.value, {color: theme.muted}]}>{formatted}</Text>
      </View>
      <View style={[styles.track, {backgroundColor: theme.surfaceMuted}]}>
        {value !== null ? (
          <View
            style={[
              styles.progress,
              {backgroundColor: theme.primary, width: `${ratio * 100}%`},
            ]}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: 17,
  },
  labels: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  value: {
    fontSize: 12,
    fontWeight: '600',
  },
  track: {
    borderRadius: 4,
    height: 7,
    overflow: 'hidden',
  },
  progress: {
    borderRadius: 4,
    height: 7,
  },
});
