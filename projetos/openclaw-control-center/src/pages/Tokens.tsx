import { useState, Suspense, lazy } from 'react'
import { useTokenUsage, useOllamaInfo, useFallbackEvents, useTokenTimeSeries } from '@/hooks/useTokens'
import { ProviderTabs } from '@/components/tokens/ProviderTabs'
import { UsageTable } from '@/components/tokens/UsageTable'
import { OllamaPanel } from '@/components/tokens/OllamaPanel'
import { FallbackHistory } from '@/components/tokens/FallbackHistory'
import { Card } from '@/components/ui'
import { Skeleton } from '@/components/ui'
import type { Provider } from '@/types'

const TimeSeriesCharts = lazy(() => import('@/components/tokens/TimeSeriesCharts').then(m => ({ default: m.TimeSeriesCharts })))

export function Tokens() {
  const tokenUsage = useTokenUsage()
  const ollamaInfo = useOllamaInfo()
  const fallbackEvents = useFallbackEvents()
  const timeSeries = useTokenTimeSeries()
  const [activeProvider, setActiveProvider] = useState<Provider>('openrouter')
  
  const providerAgents = Object.fromEntries(
    tokenUsage
      .filter(u => u.provider === activeProvider)
      .map(u => [u.agentId, timeSeries.byAgent[u.agentId] ?? []])
  )
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Tokens e Limites</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Consumo por agente, modelo e provedor. Limites contados por requisição quando o provedor os informa</p>
        </div>
      </div>
      
      <ProviderTabs activeProvider={activeProvider} onChange={setActiveProvider} />
      
      <Card variant="glass" padding="md">
        <UsageTable tokenUsage={tokenUsage} provider={activeProvider} />
      </Card>
      
      {activeProvider !== 'ollama' && (
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-2xl" />}>
          <TimeSeriesCharts 
            hourlyData={timeSeries.hourly} 
            dailyData={timeSeries.daily} 
            byAgentData={providerAgents}
          />
        </Suspense>
      )}
      
      <div className="grid gap-6 lg:grid-cols-2">
        <Card variant="glass" padding="md">
          <OllamaPanel info={ollamaInfo} />
        </Card>
        <Card variant="glass" padding="md">
          <FallbackHistory events={fallbackEvents} />
        </Card>
      </div>
    </div>
  )
}