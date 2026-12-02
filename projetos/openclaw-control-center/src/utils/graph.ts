import type { Agent, HubSpokeEdge } from '../types';

export function buildGraphData(agents: Agent[], edges: HubSpokeEdge[]) {
  const orchestrator = agents.find(a => a.id === 'orchestrator');
  const spokes = agents.filter(a => a.id !== 'orchestrator');
  
  const nodes = [
    ...(orchestrator ? [{
      id: orchestrator.id,
      name: orchestrator.name,
      color: '#3b82f6',
      size: 30,
      isCenter: true,
      state: orchestrator.state,
    }] : []),
    ...spokes.map(agent => ({
      id: agent.id,
      name: agent.name,
      color: getAgentColor(agent.id),
      size: 20,
      isCenter: false,
      state: agent.state,
    })),
  ];
  
  const links = edges.map(edge => ({
    source: edge.from,
    target: edge.to,
    type: edge.type,
    active: edge.active || false,
    timestamp: edge.timestamp,
  }));
  
  return { nodes, links };
}

function getAgentColor(agentId: string): string {
  const colors: Record<string, string> = {
    architect: '#8b5cf6',
    coder: '#10b981',
    'cli-runner': '#f59e0b',
    'ui-vision': '#ec4899',
    'tdd-tester': '#6366f1',
    'vault-local': '#14b8a6',
    researcher: '#f97316',
    'docs-writer': '#84cc16',
  };
  return colors[agentId] || '#64748b';
}

export function getSimulationConfig() {
  return {
    forceEngine: 'd3',
    d3AlphaDecay: 0.02,
    d3VelocityDecay: 0.4,
    warmupTicks: 0,
    cooldownTicks: 0,
    d3AlphaMin: 0.001,
    d3AlphaTarget: 0.1,
  };
}