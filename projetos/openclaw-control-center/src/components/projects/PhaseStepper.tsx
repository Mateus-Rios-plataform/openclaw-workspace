import { Card } from '@/components/ui'
import type { ProjectPhase } from '@/types'
import { Check, FileText, Layout, Eye, Server, CheckCircle2, Package, Circle, type LucideIcon } from 'lucide-react'
import { clsx } from 'clsx'

const phaseIcons: Record<string, LucideIcon> = {
  'file-text': FileText,
  layout: Layout,
  eye: Eye,
  server: Server,
  'check-circle-2': CheckCircle2,
  package: Package,
}

interface PhaseStepperProps {
  phaseOrder: ProjectPhase[]
  phaseLabels: Record<ProjectPhase, { label: string; color: string; icon: string }>
  currentPhase: ProjectPhase
}

export function PhaseStepper({ phaseOrder, phaseLabels, currentPhase }: PhaseStepperProps) {
  const currentIndex = phaseOrder.indexOf(currentPhase)
  
  return (
    <Card variant="glass" padding="md">
      <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-4">Fases do Projeto</h3>
      <div className="relative">
        <div className="absolute left-0 right-0 top-4 sm:top-5 h-0.5 bg-slate-200 dark:bg-slate-700" />
        <div className="relative flex items-start justify-between">
          {phaseOrder.map((phase, index) => {
            const info = phaseLabels[phase]
            const isCompleted = index < currentIndex
            const isCurrent = index === currentIndex
            const isFuture = index > currentIndex
            const PhaseIcon = phaseIcons[info.icon] ?? Circle

            return (
              <div key={phase} title={info.label} aria-label={`${info.label}${isCurrent ? ' (fase atual)' : isCompleted ? ' (concluída)' : ''}`} className="flex min-w-0 flex-1 flex-col items-center relative z-10">
                <div className={clsx(
                  'flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 transition-all duration-300',
                  isCompleted && 'bg-success-600 border-success-600 text-white',
                  isCurrent && 'bg-primary-600 border-primary-600 text-white ring-4 ring-primary-600/20',
                  isFuture && 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500',
                )}>
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <PhaseIcon className={clsx('h-5 w-5', isFuture && 'text-slate-400')} />
                  )}
                </div>
                <div className="mt-2 w-full px-0.5 text-center">
                  <p className={clsx(
                    'text-[10px] leading-tight sm:text-xs font-medium whitespace-nowrap sm:whitespace-normal',
                    !isCurrent && 'hidden sm:block',
                    isCompleted && 'text-success-600 dark:text-success-400',
                    isCurrent && 'text-primary-600 dark:text-primary-400',
                    isFuture && 'text-slate-400 dark:text-slate-500',
                  )}>
                    {info.label}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}