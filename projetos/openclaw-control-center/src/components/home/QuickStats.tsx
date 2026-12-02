import { Card } from '@/components/ui'
import { formatTokens } from '@/utils/format'
import { useAgents } from '@/hooks/useAgents'
import { useTokenUsage } from '@/hooks/useTokens'
import { useProjects } from '@/hooks/useProjects'
import { useLogs } from '@/hooks/useLogs'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'

interface QuickStatsProps {
  services: { status: string }[]
}

const stats = [
  { label: 'Agentes Ativos', icon: Icons.Users, color: 'text-primary-600 dark:text-primary-400', bg: 'bg-primary-100 dark:bg-primary-900/30' },
  { label: 'Tokens (24h)', icon: Icons.BarChart2, color: 'text-success-600 dark:text-success-400', bg: 'bg-success-100 dark:bg-success-900/30' },
  { label: 'Projetos', icon: Icons.FolderKanban, color: 'text-warning-600 dark:text-warning-400', bg: 'bg-warning-100 dark:bg-warning-900/30' },
  { label: 'Alertas', icon: Icons.AlertTriangle, color: 'text-danger-600 dark:text-danger-400', bg: 'bg-danger-100 dark:bg-danger-900/30' },
]

export function QuickStats({ services }: QuickStatsProps) {
  const agents = useAgents()
  const tokenUsage = useTokenUsage()
  const projects = useProjects()
  const logs = useLogs()
  
  const activeAgents = agents.filter(a => a.state === 'online' || a.state === 'working').length
  const totalTokens24h = tokenUsage.reduce((sum, u) => sum + u.totalTokens, 0)
  const activeProjects = projects.filter(p => p.phase !== 'delivery').length
  const errorLogs = logs.filter(l => l.level === 'error').length
  const onlineServices = services.filter(s => s.status === 'online').length
  
  const values = [activeAgents, formatTokens(totalTokens24h), activeProjects, errorLogs]
  
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, i) => (
        <Card key={stat.label} variant="glass" padding="md" className={clsx('relative overflow-hidden', i === 3 && 'border-danger-200/50 dark:border-danger-900/50')}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">{values[i]}</p>
            </div>
            <div className={clsx('flex h-12 w-12 items-center justify-center rounded-xl shrink-0', stat.bg)}>
              <stat.icon className={clsx('h-6 w-6', stat.color)} aria-hidden="true" />
            </div>
          </div>
          {i === 0 && (
            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {onlineServices}/{services.length} serviços online
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}