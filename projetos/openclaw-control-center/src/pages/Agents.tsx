import { useAgents, useHubSpokeGraph } from '@/hooks/useAgents'
import { useDetailPanel } from '@/app/providers'
import { AgentList } from '@/components/agents/AgentList'
import { AgentDetailPanel } from '@/components/agents/AgentDetailPanel'
import { HubSpokeGraph } from '@/components/agents/HubSpokeGraph'
import { AgentStatusLegend } from '@/components/agents/AgentStatusLegend'
import { Card } from '@/components/ui'

export function Agents() {
  const agents = useAgents()
  const { openPanel, closePanel } = useDetailPanel()
  const { nodes, edges } = useHubSpokeGraph()
  
  const handleAgentClick = (agentId: string) => {
    openPanel(<AgentDetailPanel agentId={agentId} onClose={closePanel} />)
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Agentes</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Monitoramento de agentes, sessões e delegações em tempo real</p>
        </div>
      </div>
      
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 2xl:grid-cols-4">
        <div className="2xl:col-span-3 min-w-0">
          <Card variant="glass" padding="md">
            <AgentList agents={agents} onAgentClick={handleAgentClick} />
          </Card>
        </div>
        <div>
          <HubSpokeGraph nodes={nodes} edges={edges} />
        </div>
      </div>
      
      <AgentStatusLegend />
    </div>
  )
}