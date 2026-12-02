import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef, useEffect } from 'react'
import { Badge } from '@/components/ui'
import { formatClockTime, formatAbsoluteTime, getLogLevelColor, getLogLevelBadge } from '@/utils/format'
import type { LogEntry, LogLevel } from '@/types'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'

interface LogStreamProps {
  logs: LogEntry[]
  autoScroll: boolean
  onLogClick: (log: LogEntry) => void
}

const levelIcons: Record<LogLevel, React.ComponentType<{ className?: string }>> = {
  debug: Icons.Bug,
  info: Icons.Info,
  warn: Icons.AlertTriangle,
  error: Icons.XCircle,
}

export function LogStream({ logs, autoScroll, onLogClick }: LogStreamProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const lastLogCount = useRef(logs.length)
  
  useEffect(() => {
    if (autoScroll && scrollContainerRef.current && logs.length > lastLogCount.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight
    }
    lastLogCount.current = logs.length
  }, [logs.length, autoScroll])
  
  const virtualizer = useVirtualizer({
    count: logs.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 48,
    overscan: 10,
  })
  
  return (
    <div className="h-full flex flex-col">
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-auto scrollbar-thin font-mono text-xs"
        role="list"
        aria-label="Logs do sistema"
        tabIndex={0}
      >
        <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((virtualRow) => (
            <div
              key={logs[virtualRow.index].id}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
              role="listitem"
            >
              <LogItem log={logs[virtualRow.index]} onClick={onLogClick} />
            </div>
          ))}
        </div>
      </div>
      {logs.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center text-slate-500 dark:text-slate-400 p-4">
          <Icons.Filter className="h-8 w-8 mb-2 opacity-50" />
          <p>Nenhum log corresponde aos filtros</p>
        </div>
      )}
    </div>
  )
}

function LogItem({ log, onClick }: { log: LogEntry; onClick: (log: LogEntry) => void }) {
  const Icon = levelIcons[log.level]
  
  return (
    <button
      onClick={() => onClick(log)}
      className={clsx(
        'w-full px-3 py-2 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50',
        'border-b border-slate-200/50 dark:border-slate-700/50',
        'transition-colors text-left focus-visible:outline-none focus-visible:bg-primary-50 dark:focus-visible:bg-primary-900/20',
        'cursor-pointer'
      )}
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onClick(log) }}
    >
      <span className={clsx('text-xs font-mono text-slate-500 dark:text-slate-400 w-20 shrink-0', 'tabular-nums')} title={formatAbsoluteTime(log.timestamp)}>
        {formatClockTime(log.timestamp)}
      </span>
      <Badge variant="outline" size="sm" className={clsx(getLogLevelBadge(log.level), 'shrink-0 w-20')}>
        <span className={clsx('relative', getLogLevelColor(log.level))} aria-hidden="true">
          {log.level === 'debug' && '●'}
          {log.level === 'info' && '●'}
          {log.level === 'warn' && '◆'}
          {log.level === 'error' && '■'}
        </span>
        {log.level.toUpperCase()}
      </Badge>
      <span className="text-slate-600 dark:text-slate-400 shrink-0 w-28 truncate font-medium">{log.service}</span>
      <Icon className={clsx('h-3.5 w-3.5 shrink-0', getLogLevelColor(log.level))} aria-hidden="true" />
      <span className="text-slate-700 dark:text-slate-300 truncate flex-1">{log.message}</span>
    </button>
  )
}