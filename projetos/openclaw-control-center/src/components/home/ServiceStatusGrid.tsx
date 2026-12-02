import { clsx } from 'clsx'
import { Card, Badge } from '@/components/ui'
import { formatUptime, formatRelativeTime, getStatusColor, getStatusBadge, getStatusLabel } from '@/utils/format'
import * as Icons from 'lucide-react'
import type { Service } from '@/types'

const iconComponents: Record<string, React.ComponentType<{ className?: string }>> = {
  cpu: Icons.Cpu,
  server: Icons.Server,
  'message-circle': Icons.MessageCircle,
  'file-text': Icons.FileText,
  shield: Icons.Shield,
  cloud: Icons.Cloud,
}

interface ServiceStatusGridProps {
  services: Service[]
}

export function ServiceStatusGrid({ services }: ServiceStatusGridProps) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Serviços</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => {
          const Icon = iconComponents[service.icon] || Icons.Box
          return (
            <Card key={service.id} variant="glass" padding="md" className="relative overflow-hidden">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={clsx(
                    'flex h-10 w-10 items-center justify-center rounded-xl shrink-0',
                    service.status === 'online' && 'bg-success-100 dark:bg-success-900/30 text-success-600 dark:text-success-400',
                    service.status === 'degraded' && 'bg-warning-100 dark:bg-warning-900/30 text-warning-600 dark:text-warning-400',
                    service.status === 'offline' && 'bg-danger-100 dark:bg-danger-900/30 text-danger-600 dark:text-danger-400',
                    service.status === 'idle' && 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
                    service.status === 'unknown' && 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
                  )}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium leading-snug text-slate-900 dark:text-slate-100">{service.name}</h3>
                    <Badge variant="outline" size="sm" className={clsx(getStatusBadge(service.status), 'mt-1 whitespace-nowrap')}>
                      <span className={clsx('relative', getStatusColor(service.status))} aria-hidden="true">
                        {service.status === 'online' && '●'}
                        {service.status === 'degraded' && '◆'}
                        {service.status === 'offline' && '■'}
                        {service.status === 'idle' && '◆'}
                        {service.status === 'unknown' && '?'}
                      </span>
                      {getStatusLabel(service.status)}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 whitespace-nowrap">
                <span className="text-xs text-slate-500 dark:text-slate-400">Uptime</span>
                <span className="text-sm font-mono text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">{formatUptime(service.uptime)}</span>
              </div>
              
              {service.details && (
                <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-slate-700/50 space-y-2">
                  {Object.entries(service.details).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-3 text-xs">
                      <span className="shrink-0 text-slate-500 dark:text-slate-400">{key}</span>
                      <span className="min-w-0 max-w-[65%] break-words text-right font-mono text-slate-900 dark:text-slate-100">{String(value)}</span>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Última verificação</span>
                <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{formatRelativeTime(service.lastCheck)}</span>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}