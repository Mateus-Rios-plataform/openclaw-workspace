import { useState } from 'react'
import { Card, Badge, Button } from '@/components/ui'
import type { Project } from '@/types'
import * as Icons from 'lucide-react'

interface GateActionsProps {
  project: Project
}

type GateKey = 'plano' | 'ui'

interface GateDefinition {
  key: GateKey
  title: string
  description: string
  command: string
  unlocked: boolean
  approved: boolean
}

function getGates(project: Project): GateDefinition[] {
  const specApproved = project.specStatus === 'aprovado'
  const uiGatePassed = project.uiApproved
  // O portão visual só abre quando o front-end chegou ao Portão Visual.
  const uiGateReached = ['gate_ui', 'backend', 'tdd_green', 'delivery'].includes(project.phase)
  return [
    {
      key: 'plano',
      title: 'Portão do Plano',
      description: 'Aprova a 01-SPEC.md e libera a construção do front-end.',
      command: `#aprovar ${project.slug}`,
      unlocked: true,
      approved: specApproved,
    },
    {
      key: 'ui',
      title: 'Portão Visual',
      description: 'Aprova o preview do front-end e libera o back-end.',
      command: `#aprovar-ui ${project.slug}`,
      unlocked: specApproved && uiGateReached,
      approved: uiGatePassed,
    },
  ]
}

export function GateActions({ project }: GateActionsProps) {
  const [copied, setCopied] = useState<GateKey | null>(null)
  const gates = getGates(project)

  const copyCommand = (gate: GateDefinition) => {
    // Dados simulados: apenas copia o comando; o envio real fica a cargo do usuário no WhatsApp.
    void navigator.clipboard?.writeText(gate.command).catch(() => undefined)
    setCopied(gate.key)
    window.setTimeout(() => setCopied(null), 2000)
  }

  return (
    <Card variant="glass" padding="md">
      <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
        <Icons.ShieldCheck className="h-5 w-5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
        Portões HITL
      </h3>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        {gates.map(gate => {
          const status = gate.approved ? 'approved' : gate.unlocked ? 'pending' : 'locked'
          return (
            <div
              key={gate.key}
              className="rounded-2xl border border-slate-200/60 dark:border-white/10 bg-white/50 dark:bg-white/5 p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{gate.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{gate.description}</p>
                </div>
                <Badge
                  variant={status === 'approved' ? 'success' : status === 'pending' ? 'warning' : 'default'}
                  size="sm"
                  className="shrink-0"
                >
                  {status === 'approved' && 'Aprovado'}
                  {status === 'pending' && 'Aguardando'}
                  {status === 'locked' && 'Bloqueado'}
                </Badge>
              </div>
              <code className="block rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
                {gate.command}
              </code>
              <Button
                variant="secondary"
                size="sm"
                disabled={status !== 'pending'}
                onClick={() => copyCommand(gate)}
                className="w-full"
              >
                {copied === gate.key ? <Icons.Check className="h-4 w-4" /> : <Icons.Copy className="h-4 w-4" />}
                {copied === gate.key ? 'Comando copiado' : 'Copiar comando'}
              </Button>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
