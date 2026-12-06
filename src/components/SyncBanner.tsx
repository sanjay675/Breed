import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {SyncStatus} from '../state/BreedProvider';
import {useAppTheme} from '../ui/theme';

interface SyncBannerProps {
  isOnline: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: number | null;
}

function freshness(timestamp: number | null): string {
  if (timestamp === null) {
    return 'Not synced yet';
  }
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) {
    return 'Updated just now';
  }
  if (minutes < 60) {
    return `Last synced ${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `Last synced ${hours}h ago`;
  }
  return `Last synced ${Math.floor(hours / 24)}d ago`;
}

export function SyncBanner({
  isOnline,
  syncStatus,
  syncError,
  lastSyncedAt,
}: SyncBannerProps): React.JSX.Element {
  const theme = useAppTheme();
  const isWarning =
    !isOnline || syncStatus === 'partial' || syncStatus === 'error';
  const message = !isOnline
    ? `Offline · ${freshness(lastSyncedAt)}`
    : syncStatus === 'syncing'
    ? 'Syncing breed library…'
    : isWarning && syncError
    ? syncError
    : freshness(lastSyncedAt);

  return (
    <View
      accessibilityRole="summary"
      style={[
        styles.container,
        {
          backgroundColor: isWarning
            ? theme.warningSurface
            : theme.surfaceMuted,
        },
      ]}
    >
      <View
        style={[
          styles.dot,
          {backgroundColor: isWarning ? theme.warning : theme.positive},
        ]}
      />
      <Text
        numberOfLines={2}
        style={[
          styles.message,
          {color: isWarning ? theme.warning : theme.muted},
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderRadius: 12,
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 10,
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    marginRight: 8,
    width: 8,
  },
  message: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
});
