import { useMemo } from 'react';
import { useRealtime } from './useRealtime';
import { allMocks, mutateAllMocks } from '../mocks';

export function useAgents() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.agents, [mocks.agents]);
}

export function useAgentMessages(agentId: string) {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(() => mocks.agentMessages[agentId] || [], [mocks.agentMessages, agentId]);
}

export function useHubSpokeGraph() {
  const mocks = useRealtime(allMocks, mutateAllMocks, 3000);
  return useMemo(
    () => ({ nodes: mocks.agents, edges: mocks.hubSpokeEdges }),
    [mocks.agents, mocks.hubSpokeEdges]
  );
}