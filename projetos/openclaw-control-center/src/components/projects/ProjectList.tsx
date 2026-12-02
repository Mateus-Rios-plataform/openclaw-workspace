import { Card, Badge, Button } from '@/components/ui'
import { PhaseStepper } from './PhaseStepper'
import { GateActions } from './GateActions'
import { PreviewGallery } from './PreviewGallery'
import { formatRelativeTime } from '@/utils/format'
import type { Project, ProjectPhase, SpecStatus } from '@/types'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'

const phaseIcons: Record<string, Icons.LucideIcon> = {
  'file-text': Icons.FileText,
  layout: Icons.Layout,
  eye: Icons.Eye,
  server: Icons.Server,
  'check-circle-2': Icons.CheckCircle2,
  package: Icons.Package,
}

// Classes literais para o Tailwind conseguir gerar o CSS (nada de strings montadas em runtime).
const phaseTones: Record<ProjectPhase, { tile: string; badge: string }> = {
  plano: {
    tile: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    badge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  },
  frontend: {
    tile: 'bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
    badge: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  },
  gate_ui: {
    tile: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    badge: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  backend: {
    tile: 'bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400',
    badge: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30',
  },
  tdd_green: {
    tile: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  delivery: {
    tile: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
}

interface ProjectListProps {
  projects: Project[]
  phaseOrder: ProjectPhase[]
  phaseLabels: Record<ProjectPhase, { label: string; color: string; icon: string }>
  specStatusLabels: Record<SpecStatus, { label: string; color: string }>
  onSelect: (slug: string | null) => void
  selectedProject: string | null
}

export function ProjectList({ projects, phaseOrder, phaseLabels, specStatusLabels, onSelect, selectedProject }: ProjectListProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Projetos Ativos ({projects.length})</h2>
      <div className="space-y-3">
        {projects.map(project => {
          const phaseInfo = phaseLabels[project.phase]
          const specInfo = specStatusLabels[project.specStatus]
          const isExpanded = selectedProject === project.slug
          const PhaseIcon = phaseIcons[phaseInfo.icon] ?? Icons.Circle
          const tone = phaseTones[project.phase]
          
          return (
            <Card key={project.slug} variant="glass" padding="md" className={clsx('transition-all duration-300', isExpanded && 'ring-2 ring-primary-500/20')}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className={clsx('flex h-12 w-12 items-center justify-center rounded-2xl shrink-0', tone.tile)}>
                    <PhaseIcon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">{project.name}</h3>
                      <Badge variant="outline" size="sm" className={clsx(tone.badge, 'text-xs')}>
                        <PhaseIcon className="h-3 w-3" aria-hidden="true" />
                        {phaseInfo.label}
                      </Badge>
                      <Badge variant="outline" size="sm" className={specInfo.color}>
                        {specInfo.label}
                      </Badge>
                      <Badge
                        variant="outline"
                        size="sm"
                        className={project.uiApproved
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}
                      >
                        {project.uiApproved ? 'UI aprovada' : 'UI não aprovada'}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono">{project.slug}</p>
                    {project.note && <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{project.note}</p>}
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Atualizado {formatRelativeTime(project.updatedAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:ml-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onSelect(isExpanded ? null : project.slug)}
                    aria-label={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                    aria-expanded={isExpanded}
                    aria-controls={`project-${project.slug}-details`}
                  >
                    {isExpanded ? <Icons.ChevronUp className="h-4 w-4" /> : <Icons.ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              
              <div
                id={`project-${project.slug}-details`}
                className={clsx('grid transition-[grid-template-rows,opacity] duration-300', isExpanded ? 'grid-rows-[1fr] opacity-100 mt-4' : 'grid-rows-[0fr] opacity-0')}
                aria-hidden={!isExpanded}
              >
                <div className="min-h-0 overflow-hidden">
                <div className="pt-4 border-t border-slate-200/50 dark:border-slate-700/50 space-y-4">
                  <PhaseStepper 
                    phaseOrder={phaseOrder} 
                    phaseLabels={phaseLabels} 
                    currentPhase={project.phase} 
                  />
                  <GateActions project={project} />
                  <PreviewGallery project={project} />
                </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      {projects.length === 0 && (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
          <Icons.FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhum projeto ativo em vault/02-Projetos-Ativos/</p>
        </div>
      )}
    </div>
  )
}