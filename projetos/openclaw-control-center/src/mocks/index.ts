export * from './services';
export * from './agents';
export * from './tokens';
export * from './projects';
export * from './logs';

import { mockServices, mockEvents, mutateServices, addRandomEvent } from './services';
import { mockAgents, mockAgentMessages, mockHubSpokeEdges, mutateAgents, mutateEdges } from './agents';
import { mockTokenUsage, mockOllamaInfo, mockFallbackEvents, mockHourlyTokens, mockDailyTokens, mockAgentHourlyData, mutateTokenUsage, addFallbackEvent } from './tokens';
import { mockProjects, phaseOrder, phaseLabels, specStatusLabels, mutateProjects } from './projects';
import { mockLogs, addRandomLog } from './logs';

export const allMocks = {
  services: mockServices,
  events: mockEvents,
  agents: mockAgents,
  agentMessages: mockAgentMessages,
  hubSpokeEdges: mockHubSpokeEdges,
  tokenUsage: mockTokenUsage,
  ollamaInfo: mockOllamaInfo,
  fallbackEvents: mockFallbackEvents,
  hourlyTokens: mockHourlyTokens,
  dailyTokens: mockDailyTokens,
  agentHourlyData: mockAgentHourlyData,
  projects: mockProjects,
  phaseOrder,
  phaseLabels,
  specStatusLabels,
  logs: mockLogs,
};

export function mutateAllMocks(mocks: typeof allMocks) {
  const agents = mutateAgents(mocks.agents);
  const tokenUsage = mutateTokenUsage(mocks.tokenUsage);
  return {
    ...mocks,
    services: mutateServices(mocks.services),
    events: addRandomEvent(mocks.events),
    agents,
    hubSpokeEdges: mutateEdges(mocks.hubSpokeEdges, agents),
    tokenUsage,
    fallbackEvents: addFallbackEvent(mocks.fallbackEvents, tokenUsage),
    projects: mutateProjects(mocks.projects),
    logs: addRandomLog(mocks.logs),
  };
}