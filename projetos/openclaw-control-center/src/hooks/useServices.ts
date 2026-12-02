import { useMemo } from 'react';
import { useRealtime } from './useRealtime';
import { allMocks, mutateAllMocks } from '../mocks';

export function useServices() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.services, [mocks.services]);
}

export function useEvents() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.events, [mocks.events]);
}