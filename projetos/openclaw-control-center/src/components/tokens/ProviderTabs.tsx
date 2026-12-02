import { Tabs, TabsList, TabsTrigger } from '@/components/ui'
import { providerLimits, providerOrder } from '@/mocks/tokens'
import type { Provider } from '@/types'
import * as Icons from 'lucide-react'

interface ProviderTabsProps {
  activeProvider: Provider
  onChange: (provider: Provider) => void
}

const providerIcons: Record<Provider, typeof Icons.Globe> = {
  openrouter: Icons.Globe,
  google: Icons.Sparkles,
  cohere: Icons.Network,
  anthropic: Icons.Terminal,
  ollama: Icons.Cpu,
}

export function ProviderTabs({ activeProvider, onChange }: ProviderTabsProps) {
  return (
    <Tabs value={activeProvider} onValueChange={value => onChange(value as Provider)}>
      <div className="max-w-full overflow-x-auto scrollbar-thin">
        <TabsList aria-label="Provedores de modelo" className="min-w-max">
          {providerOrder.map(provider => {
            const Icon = providerIcons[provider]
            return (
              <TabsTrigger key={provider} value={provider} className="whitespace-nowrap">
                <Icon className="h-4 w-4 mr-2" aria-hidden="true" />
                {providerLimits[provider].label}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </div>
    </Tabs>
  )
}
