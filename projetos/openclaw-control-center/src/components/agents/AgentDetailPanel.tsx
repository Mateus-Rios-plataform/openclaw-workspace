import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui'
import { Badge } from '@/components/ui'
import { Card } from '@/components/ui'
import { ScrollArea } from '@/components/ui'
import { formatRelativeTime, formatTokens, getStatusLabel } from '@/utils/format'
import { useAgents, useAgentMessages } from '@/hooks/useAgents'
import { useTokenUsage } from '@/hooks/useTokens'
import { maskSecrets } from '@/utils/mask'
import type { AgentMessage } from '@/types'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'

interface AgentDetailPanelProps {
  agentId: string
  onClose: () => void
}

const agentColors: Record<string, string> = {
  orchestrator: '#3b82f6',
  architect: '#8b5cf6',
  coder: '#10b981',
  'cli-runner': '#f59e0b',
  'ui-vision': '#ec4899',
  'tdd-tester': '#6366f1',
  'vault-local': '#14b8a6',
  researcher: '#f97316',
  'docs-writer': '#84cc16',
}

export function AgentDetailPanel({ agentId, onClose }: AgentDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<'conversation' | 'context' | 'metrics'>('conversation')
  const agent = useAgents().find(a => a.id === agentId)
  const messages = useAgentMessages(agentId)
  const usage = useTokenUsage().find(u => u.agentId === agentId)
  const toolCalls = messages.flatMap(m => m.toolCalls ?? [])
  
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${agentColors[agentId]}20` }}>
            <Icons.Cpu className="h-5 w-5" style={{ color: agentColors[agentId] }} aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">{agent?.name || agentId}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {agent ? `${getStatusLabel(agent.state)} · ${agent.model}` : `Sessão: ${agentId}`}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Fechar">
          <Icons.X className="h-5 w-5" />
        </button>
      </div>
      
      <Tabs value={activeTab} onValueChange={value => setActiveTab(value as typeof activeTab)} className="flex-1 overflow-hidden">
        <TabsList className="mb-4">
          <TabsTrigger value="conversation">Conversa</TabsTrigger>
          <TabsTrigger value="context">Contexto</TabsTrigger>
          <TabsTrigger value="metrics">Métricas</TabsTrigger>
        </TabsList>
        
        <TabsContent value="conversation" className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-4 p-2">
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-slate-500 dark:text-slate-400">
                  Nenhuma mensagem nesta sessão
                </div>
              ) : (
                messages.map((msg, i) => (
                  <MessageItem key={`${msg.id}-${i}`} message={msg} />
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>
        
        <TabsContent value="context" className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-4 p-2">
              <Card variant="glass" padding="md">
                <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-3">Prompt de sistema (simulado)</h3>
                <pre className="text-sm text-slate-600 dark:text-slate-400 font-mono whitespace-pre-wrap bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                  {`Você é o ${agent?.name || agentId} do ecossistema OpenClaw.
Siga as diretrizes do AGENTS.md e do SOUL.md.
Tarefa atual: ${agent?.currentTask ?? '—'}`}
                </pre>
              </Card>
              
              <Card variant="glass" padding="md">
                <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-3">Skills autorizadas</h3>
                <div className="flex flex-wrap gap-2">
                  {(agent?.skills ?? []).map(skill => (
                    <Badge key={skill} variant="outline" size="sm">{skill}</Badge>
                  ))}
                </div>
              </Card>
              
              <Card variant="glass" padding="md">
                <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-3">Variáveis de sessão</h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Sessão</dt><dd className="font-mono text-slate-900 dark:text-slate-100">{agent?.sessionId ?? agentId}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Modelo</dt><dd className="font-mono text-right text-slate-900 dark:text-slate-100">{agent?.model ?? '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Provedor</dt><dd className="font-mono text-right text-slate-900 dark:text-slate-100">{agent?.provider ?? '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Fallback</dt><dd className="font-mono text-right text-slate-900 dark:text-slate-100">{agent?.fallback ?? '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Projeto</dt><dd className="font-mono text-slate-900 dark:text-slate-100">{agent?.projectSlug ?? '—'}</dd></div>
                </dl>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>
        
        <TabsContent value="metrics" className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="grid gap-4 p-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <MetricCard label="Tokens de entrada" value={formatTokens(usage?.inputTokens ?? 0)} icon={Icons.ArrowDownLeft} color="#2563eb" />
                <MetricCard label="Tokens de saída" value={formatTokens(usage?.outputTokens ?? 0)} icon={Icons.ArrowUpRight} color="#16a34a" />
                <MetricCard label="Requisições hoje" value={String(usage?.requestsToday ?? 0)} icon={Icons.Activity} color="#d97706" />
                <MetricCard label="Requisições/min" value={String(usage?.rpm ?? 0)} icon={Icons.Clock} color="#7c3aed" />
              </div>
              
              <Card variant="glass" padding="md">
                <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-3">Últimas chamadas de ferramenta</h3>
                <div className="space-y-2 max-h-64 overflow-auto">
                  {toolCalls.length === 0 && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma chamada de ferramenta nesta sessão</p>
                  )}
                  {toolCalls.map(call => (
                    <div key={call.id} className="flex items-center gap-2 text-sm font-mono text-slate-600 dark:text-slate-400 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <Icons.Terminal className="h-4 w-4 shrink-0 text-primary-600" />
                      <span className="break-all">{call.name}: {String(Object.values(call.args)[0] ?? '')}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  )
}

const roleLabels: Record<AgentMessage['role'], string> = {
  user: 'Usuário',
  assistant: 'Assistente',
  tool: 'Ferramenta',
  system: 'Sistema',
}

function MessageItem({ message }: { message: AgentMessage }) {
  const roleColors = {
    user: 'bg-primary-100 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100',
    assistant: 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100',
    tool: 'bg-warning-100 dark:bg-warning-900/30 text-warning-900 dark:text-warning-100',
    system: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
  }
  
  const roleIcons = {
    user: Icons.User,
    assistant: Icons.Bot,
    tool: Icons.Wrench,
    system: Icons.Info,
  }
  
  const Icon = roleIcons[message.role]
  
  return (
    <div className={clsx('rounded-xl p-3 max-w-[400px]', roleColors[message.role])}>
      <div className="flex items-center gap-2 mb-1">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="text-xs font-medium">{roleLabels[message.role]}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400 ml-auto">{formatRelativeTime(message.timestamp)}</span>
      </div>
      <pre className="text-sm whitespace-pre-wrap break-words font-mono">{maskSecrets(message.content)}</pre>
      {message.toolCalls && message.toolCalls.length > 0 && (
        <div className="mt-2 space-y-1">
          {message.toolCalls.map((tc, i) => (
            <div key={i} className="text-xs font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded p-1.5">
              🔧 {tc.name}({JSON.stringify(tc.args).slice(0, 80)}...)
            </div>
          ))}
        </div>
      )}
      {message.toolOutput && (
        <div className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded p-1.5">
          → {maskSecrets(message.toolOutput).slice(0, 200)}
        </div>
      )}
    </div>
  )
}

function MetricCard({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; color: string }) {
  return (
    <Card variant="glass" padding="md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{value}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${color}1a` }}>
          <Icon className="h-5 w-5" style={{ color }} aria-hidden="true" />
        </div>
      </div>
    </Card>
  )
}