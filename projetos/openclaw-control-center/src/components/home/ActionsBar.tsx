import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'

const actions = [
  { id: 'start', label: 'Iniciar Sistema', icon: Icons.Play, variant: 'success' as const, script: 'scripts/start_system.sh', destructive: false },
  { id: 'stop', label: 'Parar Sistema', icon: Icons.Square, variant: 'danger' as const, script: 'scripts/stop_system.sh', destructive: true },
  { id: 'restart', label: 'Reiniciar', icon: Icons.RotateCcw, variant: 'secondary' as const, script: 'scripts/restart_system.sh', destructive: true },
  { id: 'status', label: 'Status', icon: Icons.Activity, variant: 'ghost' as const, script: 'scripts/status_system.sh', destructive: false },
  { id: 'tunnel', label: 'Preview Tunnel', icon: Icons.Cloud, variant: 'ghost' as const, script: 'scripts/preview_tunnel.sh', destructive: false, disabled: true },
  { id: 'whatsapp', label: 'Teste WhatsApp', icon: Icons.MessageCircle, variant: 'primary' as const, script: 'scripts/notify.sh', destructive: false },
]

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  onConfirm: () => void
  confirmLabel: string
  confirmVariant?: 'danger' | 'primary'
}

function ConfirmDialog({ open, onOpenChange, title, description, onConfirm, confirmLabel, confirmVariant = 'danger' }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant={confirmVariant} onClick={() => { onConfirm(); onOpenChange(false); }}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ActionsBar() {
  const [confirmAction, setConfirmAction] = useState<typeof actions[0] | null>(null)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  
  const handleAction = (action: typeof actions[0]) => {
    if (action.destructive) {
      setConfirmAction(action)
      return
    }
    executeAction(action)
  }
  
  const executeAction = (action: typeof actions[0]) => {
    // Simulate command execution
    setToast({ message: `Executando: ${action.script}`, type: 'success' })
    setTimeout(() => setToast(null), 3000)
  }
  
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Ações Rápidas</h2>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        {actions.map((action) => (
          <Button
            key={action.id}
            variant={action.variant}
            disabled={action.disabled}
            onClick={() => handleAction(action)}
            className="w-full justify-start gap-3"
          >
            <action.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{action.label}</span>
            {action.disabled && <Icons.Lock className="h-4 w-4 ml-auto opacity-50" />}
          </Button>
        ))}
      </div>

      {confirmAction && (
        <ConfirmDialog
          open={true}
          onOpenChange={(open) => { if (!open) setConfirmAction(null) }}
          title={`Confirmar: ${confirmAction.label}`}
          description={<>Tem certeza que deseja executar <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-xs font-mono">{confirmAction.script}</code>? (simulado)</>}
          onConfirm={() => executeAction(confirmAction)}
          confirmLabel={confirmAction.label}
          confirmVariant={confirmAction.variant === 'danger' ? 'danger' : 'primary'}
        />
      )}
      
      {toast && (
        <div className={clsx(
          'fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl text-sm font-medium animate-slide-in',
          'flex items-center gap-2',
          toast.type === 'success' 
            ? 'bg-success-600 text-white' 
            : 'bg-danger-600 text-white'
        )} role="alert">
          {toast.message}
        </div>
      )}
    </div>
  )
}