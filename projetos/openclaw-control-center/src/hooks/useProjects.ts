import { useMemo } from 'react';
import { useRealtime } from './useRealtime';
import { allMocks, mutateAllMocks } from '../mocks';

export function useProjects() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.projects, [mocks.projects]);
}

export function usePhaseData() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(
    () => ({
      phaseOrder: mocks.phaseOrder,
      phaseLabels: mocks.phaseLabels,
      specStatusLabels: mocks.specStatusLabels,
    }),
    [mocks.phaseOrder, mocks.phaseLabels, mocks.specStatusLabels]
  );
}