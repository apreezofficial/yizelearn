import React, {useCallback, useState} from 'react';
import {RefreshControl} from 'react-native';
import {colors} from '../theme/tokens';

/** Reusable pull-to-refresh control for ScrollView and FlatList across all screens. */
export function usePullToRefresh(onRefresh?: () => Promise<unknown> | void) {
  const [refreshing, setRefreshing] = useState(false);
  const trigger = useCallback(async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh, refreshing]);

  if (!onRefresh) return undefined;
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => void trigger()}
      tintColor={colors.blue700}
      colors={[colors.blue700]}
    />
  );
}
