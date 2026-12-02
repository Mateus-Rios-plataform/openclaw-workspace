import { useState, useMemo } from 'react'
import { useLogs, useLogFilters, useFilteredLogs } from '@/hooks/useLogs'
import { LogStream } from '@/components/logs/LogStream'
import { LogFilters } from '@/components/logs/LogFilters'
import { Card } from '@/components/ui'
import { Badge } from '@/components/ui'
import { Button } from '@/components/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui'
import { formatRelativeTime, formatAbsoluteTime } from '@/utils/format'
import { clsx } from 'clsx'
import type { LogLevel } from '@/types'

export function Logs() {
  const logs = useLogs()
  const [filters, setFilters] = useLogFilters()
  const [autoScroll, setAutoScroll] = useState(true)
  const [selectedLog, setSelectedLog] = useState<typeof logs[0] | null>(null)
  
  const services = useMemo(() => [...new Set(logs.map(l => l.service))].sort(), [logs])
  const levels: LogLevel[] = ['debug', 'info', 'warn', 'error']
  
  const filteredLogs = useFilteredLogs(logs, filters)
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Logs do Sistema</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Stream de logs filtrável com mascaramento automático de segredos</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={e => setAutoScroll(e.target.checked)}
              className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            Auto-scroll
          </label>
          <Badge variant="outline" size="sm" className={filteredLogs.length === logs.length ? 'text-success-600' : 'text-primary-600'}>
            {filteredLogs.length} / {logs.length}
          </Badge>
        </div>
      </div>
      
      <Card variant="glass" padding="none">
        <LogFilters 
          filters={filters} 
          setFilters={setFilters}
          services={services}
          levels={levels}
        />
      </Card>
      
      <Card variant="glass" padding="none" className="h-[600px] overflow-hidden">
        <LogStream 
          logs={filteredLogs} 
          autoScroll={autoScroll}
          onLogClick={setSelectedLog}
        />
      </Card>
      
      {selectedLog && (
        <Dialog open={true} onOpenChange={open => !open && setSelectedLog(null)}>
          <DialogContent size="lg">
            <DialogHeader>
              <DialogTitle>Detalhe do Log</DialogTitle>
              <DialogDescription>{selectedLog.service} · {selectedLog.level.toUpperCase()} · {formatAbsoluteTime(selectedLog.timestamp)}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-4 text-sm">
                <div><span className="text-slate-500 dark:text-slate-400">Serviço</span><p className="font-mono text-slate-900 dark:text-slate-100">{selectedLog.service}</p></div>
                <div><span className="text-slate-500 dark:text-slate-400">Nível</span><Badge variant="outline" size="sm" className={clsx(
                  selectedLog.level === 'error' && 'border-danger-500 text-danger-600',
                  selectedLog.level === 'warn' && 'border-warning-500 text-warning-600',
                  selectedLog.level === 'info' && 'border-primary-500 text-primary-600',
                  selectedLog.level === 'debug' && 'border-slate-500 text-slate-600'
                )}>{selectedLog.level.toUpperCase()}</Badge></div>
                <div><span className="text-slate-500 dark:text-slate-400">Timestamp</span><p className="font-mono text-slate-900 dark:text-slate-100">{formatAbsoluteTime(selectedLog.timestamp)}</p></div>
                <div><span className="text-slate-500 dark:text-slate-400">Relativo</span><p className="font-mono text-slate-900 dark:text-slate-100">{formatRelativeTime(selectedLog.timestamp)}</p></div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Mensagem (sanitizada)</label>
                <pre className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-mono whitespace-pre-wrap text-slate-900 dark:text-slate-100 overflow-auto max-h-64">
                  {selectedLog.message}
                </pre>
              </div>
              {selectedLog.raw && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Mensagem Original (com segredos mascarados)</label>
                  <pre className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-mono whitespace-pre-wrap text-slate-900 dark:text-slate-100 overflow-auto max-h-64">
                    {selectedLog.raw}
                  </pre>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setSelectedLog(null)}>Fechar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}