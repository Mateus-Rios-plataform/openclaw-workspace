import { useServices, useEvents } from '@/hooks/useServices'
import { useTheme } from '@/app/providers'
import { ServiceStatusGrid } from '@/components/home/ServiceStatusGrid'
import { EventTimeline } from '@/components/home/EventTimeline'
import { QuickStats } from '@/components/home/QuickStats'
import { ActionsBar } from '@/components/home/ActionsBar'
import { Card } from '@/components/ui'

export function Home() {
  const services = useServices()
  const events = useEvents()
  const { darkMode } = useTheme()
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Visão Geral</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Status dos serviços e eventos recentes do ecossistema OpenClaw</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500 dark:text-slate-400 hidden sm:block">
            Tema: {darkMode ? 'Escuro' : 'Claro'}
          </span>
        </div>
      </div>
      
      <QuickStats services={services} />
      <ServiceStatusGrid services={services} />
      
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card variant="glass" padding="md">
            <EventTimeline events={events} />
          </Card>
        </div>
        <div>
          <Card variant="glass" padding="md">
            <ActionsBar />
          </Card>
        </div>
      </div>
    </div>
  )
}