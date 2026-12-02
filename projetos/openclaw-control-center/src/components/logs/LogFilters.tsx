import { useState } from 'react'
import { Badge } from '@/components/ui'
import { Button } from '@/components/ui'
import { Select, SelectItem } from '@/components/ui'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'
import { getLogLevelBadge } from '@/utils/format'
import type { LogLevel } from '@/types'
import type { LogFilterState } from '@/hooks/useLogs'

interface LogFiltersProps {
  filters: LogFilterState
  setFilters: (filters: LogFilterState) => void
  services: string[]
  levels: LogLevel[]
}

export function LogFilters({ filters, setFilters, services, levels }: LogFiltersProps) {
  const [search, setSearch] = useState(filters.search)
  const [regex, setRegex] = useState(filters.regex)
  
  const handleSearchChange = (value: string) => {
    setSearch(value)
    setFilters({ ...filters, search: value })
  }
  
  const handleRegexChange = (checked: boolean) => {
    setRegex(checked)
    setFilters({ ...filters, regex: checked })
  }
  
  const handleServiceToggle = (service: string) => {
    const newServices = filters.services.includes(service)
      ? filters.services.filter(s => s !== service)
      : [...filters.services, service]
    setFilters({ ...filters, services: newServices })
  }
  
  const handleLevelToggle = (level: LogLevel) => {
    const newLevels = filters.levels.includes(level)
      ? filters.levels.filter(l => l !== level)
      : [...filters.levels, level]
    setFilters({ ...filters, levels: newLevels })
  }
  
  const handleTimeRangeChange = (range: LogFilterState['timeRange']) => {
    setFilters({ ...filters, timeRange: range })
  }
  
  const clearAll = () => {
    setFilters({ services: [], levels: [], timeRange: '1h', search: '', regex: false })
    setSearch('')
    setRegex(false)
  }
  
  const hasActiveFilters = filters.services.length > 0 || filters.levels.length > 0 || filters.search || filters.regex
  
  return (
    <div className="p-4 space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar nos logs..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
            aria-label="Buscar nos logs"
          />
        </div>
        
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={regex}
            onChange={e => handleRegexChange(e.target.checked)}
            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-slate-600 dark:text-slate-400">Regex</span>
        </label>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Icons.Filter className="h-4 w-4" />
              Filtros
              <Icons.ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Serviços</DropdownMenuLabel>
            {services.map(service => (
              <DropdownMenuCheckboxItem
                key={service}
                checked={filters.services.includes(service)}
                onCheckedChange={() => handleServiceToggle(service)}
              >
                {service}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Níveis</DropdownMenuLabel>
            {levels.map(level => (
              <DropdownMenuCheckboxItem
                key={level}
                checked={filters.levels.includes(level)}
                onCheckedChange={() => handleLevelToggle(level)}
              >
                {level.toUpperCase()}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Período</DropdownMenuLabel>
            {(['5m', '1h', '24h', 'custom'] as const).map(range => (
              <DropdownMenuItem
                key={range}
                onSelect={() => handleTimeRangeChange(range)}
              >
                {range === '5m' && 'Últimos 5 minutos'}
                {range === '1h' && 'Última hora'}
                {range === '24h' && 'Últimas 24 horas'}
                {range === 'custom' && 'Personalizado'}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        
        <Select className="w-40 shrink-0" value={filters.timeRange} onValueChange={value => handleTimeRangeChange(value as LogFilterState['timeRange'])}>
          <SelectItem value="5m">5 min</SelectItem>
          <SelectItem value="1h">1 hora</SelectItem>
          <SelectItem value="24h">24 horas</SelectItem>
          <SelectItem value="custom">Custom</SelectItem>
        </Select>
      </div>
      
      {(filters.services.length > 0 || filters.levels.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {filters.services.map(service => (
            <Badge key={service} variant="outline" size="sm" className="gap-1" onClick={() => handleServiceToggle(service)}>
              <Icons.Filter className="h-3 w-3" />
              {service}
              <Icons.X className="h-3 w-3" />
            </Badge>
          ))}
          {filters.levels.map(level => (
            <Badge key={level} variant="outline" size="sm" className={clsx('gap-1', getLogLevelBadge(level))} onClick={() => handleLevelToggle(level)}>
              <Icons.Tag className="h-3 w-3" />
              {level.toUpperCase()}
              <Icons.X className="h-3 w-3" />
            </Badge>
          ))}
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
              <Icons.X className="h-4 w-4 mr-1" />
              Limpar todos
            </Button>
          )}
        </div>
      )}
    </div>
  )
}