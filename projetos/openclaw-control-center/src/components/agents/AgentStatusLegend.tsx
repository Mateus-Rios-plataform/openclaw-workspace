import { Badge } from '@/components/ui'
import { clsx } from 'clsx'
import * as Icons from 'lucide-react'

const statuses = [
  { key: 'online', label: 'Online', icon: Icons.Wifi, color: 'text-success-600 dark:text-success-400', bg: 'bg-success-100 dark:bg-success-900/30' },
  { key: 'working', label: 'Trabalhando', icon: Icons.Activity, color: 'text-primary-600 dark:text-primary-400', bg: 'bg-primary-100 dark:bg-primary-900/30' },
  { key: 'idle', label: 'Parado', icon: Icons.PauseCircle, color: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800' },
  { key: 'offline', label: 'Offline', icon: Icons.WifiOff, color: 'text-slate-400 dark:text-slate-500', bg: 'bg-slate-100 dark:bg-slate-800' },
  { key: 'error', label: 'Erro', icon: Icons.AlertCircle, color: 'text-danger-600 dark:text-danger-400', bg: 'bg-danger-100 dark:bg-danger-900/30' },
]

export function AgentStatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50" role="group" aria-label="Legenda de status dos agentes">
      {statuses.map(status => (
        <Badge key={status.key} variant="outline" size="sm" className={clsx('gap-1.5', status.bg)}>
          <status.icon className={clsx('h-3.5 w-3.5', status.color)} aria-hidden="true" />
          {status.label}
        </Badge>
      ))}
    </div>
  )
}