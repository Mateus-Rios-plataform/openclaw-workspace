import { useState } from 'react'
import { useProjects, usePhaseData } from '@/hooks/useProjects'
import { ProjectList } from '@/components/projects/ProjectList'
import { Card } from '@/components/ui'

export function Projects() {
  const projects = useProjects()
  const { phaseOrder, phaseLabels, specStatusLabels } = usePhaseData()
  const [selectedProject, setSelectedProject] = useState<string | null>(null)
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Projetos e Portões HITL</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Acompanhamento de fases, aprovações e previews dos projetos ativos</p>
        </div>
      </div>
      
      <Card variant="glass" padding="md">
        <ProjectList 
          projects={projects} 
          phaseOrder={phaseOrder}
          phaseLabels={phaseLabels}
          specStatusLabels={specStatusLabels}
          onSelect={setSelectedProject}
          selectedProject={selectedProject}
        />
      </Card>
    </div>
  )
}