import { Badge } from '@/components/ui'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef } from 'react'
import { formatRelativeTime, formatAbsoluteTime } from '@/utils/format'
import type { FallbackEvent } from '@/types'
import * as Icons from 'lucide-react'

interface FallbackHistoryProps {
  events: FallbackEvent[]
}

export function FallbackHistory({ events }: FallbackHistoryProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  
  const virtualizer = useVirtualizer({
    count: events.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 96,
    overscan: 5,
  })
  
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Histórico de Fallbacks</h2>
        <Badge variant="outline" size="sm">{events.length} eventos</Badge>
      </div>
      
      {events.length === 0 ? (
        <div className="text-center py-8 text-slate-500 dark:text-slate-400">
          <Icons.ShieldCheck className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>Nenhum fallback necessário</p>
        </div>
      ) : (
        <div ref={parentRef} className="h-72 overflow-auto scrollbar-thin rounded-xl border border-slate-200/50 dark:border-slate-700/50">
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
              >
                <FallbackItem event={events[virtualRow.index]} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function FallbackItem({ event }: { event: FallbackEvent }) {
  return (
    <div className="px-3 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 border-b border-slate-200/50 dark:border-slate-700/50 last:border-0">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2">
          <Icons.ArrowRightLeft className="h-4 w-4 text-warning-600 dark:text-warning-400" aria-hidden="true" />
          <span className="font-medium text-slate-900 dark:text-slate-100 text-sm">Fallback de provedor · {event.agentId}</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap" title={formatAbsoluteTime(event.timestamp)}>
          {formatRelativeTime(event.timestamp)}
        </span>
      </div>
      <div className="flex items-center gap-2 text-sm ml-6">
        <span className="font-mono text-slate-600 dark:text-slate-400">{event.fromProvider}</span>
        <Icons.ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-mono text-success-600 dark:text-success-400 font-semibold">{event.toProvider}</span>
      </div>
      <div className="flex items-center gap-3 mt-2 ml-6 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <Icons.Info className="h-3 w-3" />
          {event.reason}
        </span>
      </div>
    </div>
  )
}