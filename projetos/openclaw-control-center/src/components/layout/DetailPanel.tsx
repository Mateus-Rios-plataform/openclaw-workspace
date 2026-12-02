import { twMerge } from 'tailwind-merge'
import { useDetailPanel } from '@/app/providers'
import { X } from 'lucide-react'

export function DetailPanel() {
  const { open, content, closePanel } = useDetailPanel()
  
  if (!open || !content) return null
  
  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="detail-panel-title">
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        onClick={closePanel}
        aria-hidden="true"
      />
      <div
        className={twMerge(
          'fixed right-0 top-0 z-50 h-full w-full max-w-3xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 shadow-xl',
          'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-right-full',
          'flex flex-col'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-700">
          <h2 id="detail-panel-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
            Detalhes
          </h2>
          <button
            onClick={closePanel}
            className={twMerge(
              'flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
              'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
              'hover:bg-slate-100 dark:hover:bg-slate-800',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50'
            )}
            aria-label="Fechar painel de detalhes"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
          {content}
        </div>
      </div>
    </div>
  )
}