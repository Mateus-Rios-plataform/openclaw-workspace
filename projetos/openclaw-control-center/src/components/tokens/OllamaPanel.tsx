import { Badge } from '@/components/ui'
import { formatBytes } from '@/utils/format'
import type { OllamaInfo } from '@/types'
import * as Icons from 'lucide-react'

interface OllamaPanelProps {
  info: OllamaInfo
}

export function OllamaPanel({ info }: OllamaPanelProps) {
  const vramPercent = (info.vramUsedMb / info.vramTotalMb) * 100
  
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 dark:bg-green-900/30">
            <Icons.Cpu className="h-5 w-5 text-green-600 dark:text-green-400" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Ollama (Local)</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Modelos rodando na {info.gpu}</p>
          </div>
        </div>
        <Badge variant="success" size="sm" className="gap-1">
          <Icons.CheckCircle className="h-3 w-3" />
          Gratuito · Local
        </Badge>
      </div>
      
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Modelo ativo</span>
            <span className="font-mono text-sm text-slate-900 dark:text-slate-100">{info.model}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Modelos instalados</p>
          <div className="flex flex-wrap gap-1.5">
            {info.installedModels.map(model => (
              <Badge key={model} variant="outline" size="sm" className="font-mono">{model}</Badge>
            ))}
          </div>
        </div>
        
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">VRAM</span>
            <span className="font-mono text-sm text-slate-900 dark:text-slate-100">
              {formatBytes(info.vramUsedMb * 1024 * 1024)} / {formatBytes(info.vramTotalMb * 1024 * 1024)}
            </span>
          </div>
          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${vramPercent}%`,
                backgroundColor: vramPercent > 90 ? '#f43f5e' : vramPercent > 70 ? '#f59e0b' : '#10b981',
              }}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{vramPercent.toFixed(1)}% utilizada</p>
        </div>
        
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">Contexto (num_ctx)</p>
            <p className="font-mono text-lg text-slate-900 dark:text-slate-100 tabular-nums">{info.numCtx.toLocaleString()} tokens</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">Keep Alive</p>
            <p className="font-mono text-lg text-slate-900 dark:text-slate-100">{info.keepAlive}</p>
          </div>
        </div>
        
        <div className="pt-3 border-t border-slate-200/50 dark:border-slate-700/50">
          <div className="flex items-center gap-2 text-sm">
            <Icons.Shield className="h-4 w-4 text-green-600 dark:text-green-400" aria-hidden="true" />
            <span className="text-slate-700 dark:text-slate-300">Custo: <strong className="text-green-600 dark:text-green-400">R$ 0,00</strong></span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 ml-6">Execução local: sem limite de provedor</p>
        </div>
      </div>
    </div>
  )
}