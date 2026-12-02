import { clsx } from 'clsx'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef } from 'react'
import { formatRelativeTime, formatAbsoluteTime, getLogLevelBadge } from '@/utils/format'
import type { EventEntry } from '@/types'
import * as Icons from 'lucide-react'
import { Badge } from '@/components/ui'

const levelIcons = {
  info: Icons.Info,
  warning: Icons.AlertTriangle,
  success: Icons.CheckCircle2,
  error: Icons.XCircle,
}

const levelColors = {
  info: 'text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/30',
  warning: 'text-warning-600 dark:text-warning-400 bg-warning-100 dark:bg-warning-900/30',
  success: 'text-success-600 dark:text-success-400 bg-success-100 dark:bg-success-900/30',
  error: 'text-danger-600 dark:text-danger-400 bg-danger-100 dark:bg-danger-900/30',
}

interface EventTimelineProps {
  events: EventEntry[]
}

export function EventTimeline({ events }: EventTimelineProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  
  const virtualizer = useVirtualizer({
    count: events.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72,
    overscan: 5,
  })
  
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Linha do Tempo</h2>
        <span className="text-sm text-slate-500 dark:text-slate-400">{events.length} eventos</span>
      </div>
      
      <div ref={parentRef} className="h-96 overflow-auto scrollbar-thin" role="list" aria-label="Eventos recentes">
        <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((virtualRow) => (
            <div
              key={events[virtualRow.index].id}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${virtualRow.start}px)`,
              }}
              role="listitem"
            >
              <EventItem event={events[virtualRow.index]} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function EventItem({ event }: { event: EventEntry }) {
  const Icon = levelIcons[event.level]
  
  return (
    <div className="flex items-start gap-3 px-2 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
      <div className={clsx('flex h-8 w-8 items-center justify-center rounded-lg shrink-0', levelColors[event.level])}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{event.service}</span>
            <Badge variant="outline" size="sm" className={clsx(getLogLevelBadge(event.level), 'text-xs')}>
              {event.level.toUpperCase()}
            </Badge>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap" title={formatAbsoluteTime(event.timestamp)}>
            {formatRelativeTime(event.timestamp)}
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 truncate">{event.message}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">{event.type}</span>
        </div>
      </div>
    </div>
  )
}