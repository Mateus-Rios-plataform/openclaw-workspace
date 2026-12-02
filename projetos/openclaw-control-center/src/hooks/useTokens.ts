import { useMemo } from 'react';
import { useRealtime } from './useRealtime';
import { allMocks, mutateAllMocks } from '../mocks';

export function useTokenUsage() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.tokenUsage, [mocks.tokenUsage]);
}

export function useOllamaInfo() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.ollamaInfo, [mocks.ollamaInfo]);
}

export function useFallbackEvents() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.fallbackEvents, [mocks.fallbackEvents]);
}

export function useTokenTimeSeries() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(
    () => ({
      hourly: mocks.hourlyTokens,
      daily: mocks.dailyTokens,
      byAgent: mocks.agentHourlyData,
    }),
    [mocks.hourlyTokens, mocks.dailyTokens, mocks.agentHourlyData]
  );
}