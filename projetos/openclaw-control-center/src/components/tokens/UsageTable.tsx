import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { Badge } from '@/components/ui'
import { formatTokens, formatPercentage } from '@/utils/format'
import { providerLimits } from '@/mocks/tokens'
import type { TokenUsage, Provider } from '@/types'
import * as Icons from 'lucide-react'

interface UsageTableProps {
  tokenUsage: TokenUsage[]
  provider: Provider
}

const NOT_INFORMED = 'não informado — ver painel do provedor'

function barColor(percent: number) {
  return percent > 90 ? '#f43f5e' : percent > 70 ? '#f59e0b' : '#10b981'
}

export function UsageTable({ tokenUsage, provider }: UsageTableProps) {
  const filtered = tokenUsage.filter(u => u.provider === provider)
  const limit = providerLimits[provider]

  if (filtered.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 dark:text-slate-400">Nenhum agente usa {limit.label}</p>
      </div>
    )
  }

  const totalRequests = filtered.reduce((sum, u) => sum + u.requestsToday, 0)
  const totalRpm = filtered.reduce((sum, u) => sum + u.rpm, 0)
  const dailyPercent = limit.dailyRequests ? formatPercentage(totalRequests, limit.dailyRequests) : 0
  const rpmPercent = limit.perMinute ? formatPercentage(totalRpm, limit.perMinute) : 0

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Uso por Agente × Modelo — {limit.label}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{limit.note}</p>
      </div>

      {limit.dailyRequests ? (
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Requisições hoje (conta)</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{totalRequests} / {limit.dailyRequests}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${dailyPercent}%`, backgroundColor: barColor(dailyPercent) }} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Requisições por minuto (conta)</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{totalRpm} / {limit.perMinute}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${rpmPercent}%`, backgroundColor: barColor(rpmPercent) }} />
            </div>
          </div>
        </div>
      ) : provider !== 'ollama' ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
          <Icons.Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Limite: <strong className="text-slate-900 dark:text-slate-100">{NOT_INFORMED}</strong></span>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agente</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead className="text-right">Entrada</TableHead>
              <TableHead className="text-right">Saída</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Req. hoje</TableHead>
              <TableHead className="text-right">Req./min</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(usage => (
              <TableRow key={`${usage.agentId}-${usage.model}`}>
                <TableCell className="font-medium text-slate-900 dark:text-slate-100">{usage.agentId}</TableCell>
                <TableCell className="font-mono text-sm text-slate-600 dark:text-slate-400">{usage.model}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatTokens(usage.inputTokens)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{formatTokens(usage.outputTokens)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums font-semibold">{formatTokens(usage.totalTokens)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{usage.requestsToday}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  <Badge variant="outline" size="sm">{usage.rpm}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {limit.dailyRequests && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Badge variant="outline" className="bg-success-100 dark:bg-success-900/30 text-success-800 dark:text-success-300 border-success-200">Verde: {'<'} 70%</Badge>
          <Badge variant="outline" className="bg-warning-100 dark:bg-warning-900/30 text-warning-800 dark:text-warning-300 border-warning-200">Amarelo: 70-90%</Badge>
          <Badge variant="outline" className="bg-danger-100 dark:bg-danger-900/30 text-danger-800 dark:text-danger-300 border-danger-200">Vermelho: {'>'} 90%</Badge>
        </div>
      )}
    </div>
  )
}
