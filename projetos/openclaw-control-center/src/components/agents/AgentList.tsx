import { clsx } from 'clsx'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui'
import { Badge } from '@/components/ui'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef, useMemo, useState } from 'react'
import { formatRelativeTime, getStatusBadge, getStatusColor, getStatusLabel } from '@/utils/format'
import type { Agent } from '@/types'
import * as Icons from 'lucide-react'

const stateIcons = {
  online: Icons.Wifi,
  working: Icons.Activity,
  idle: Icons.PauseCircle,
  offline: Icons.WifiOff,
  error: Icons.AlertCircle,
}

interface AgentListProps {
  agents: Agent[]
  onAgentClick: (agentId: string) => void
}

export function AgentList({ agents, onAgentClick }: AgentListProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  const [sortConfig, setSortConfig] = useState<{ key: keyof Agent; direction: 'asc' | 'desc' } | null>(null)
  const [filterState, setFilterState] = useState<string>('all')
  const [search, setSearch] = useState('')
  
  const filteredAgents = useMemo(() => {
    let result = agents
    
    if (filterState !== 'all') {
      result = result.filter(a => a.state === filterState)
    }
    
    if (search) {
      const term = search.toLowerCase()
      result = result.filter(a => 
        a.name.toLowerCase().includes(term) ||
        a.model.toLowerCase().includes(term) ||
        a.currentTask?.toLowerCase().includes(term) ||
        a.projectSlug?.toLowerCase().includes(term)
      )
    }
    
    if (sortConfig) {
      result = [...result].sort((a, b) => {
        const aVal = a[sortConfig.key] ?? ''
        const bVal = b[sortConfig.key] ?? ''
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }
    
    return result
  }, [agents, filterState, search, sortConfig])
  
  const virtualizer = useVirtualizer({
    count: filteredAgents.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56,
    overscan: 5,
  })
  
  const virtualItems = virtualizer.getVirtualItems()
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0
  const paddingBottom = virtualItems.length > 0 ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end : 0
  
  const handleSort = (key: keyof Agent) => {
    setSortConfig(current => ({
      key,
      direction: current?.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }))
  }
  
  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <div className="relative flex-1">
          <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar agentes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
            aria-label="Buscar agentes"
          />
        </div>
        <select
          value={filterState}
          onChange={e => setFilterState(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
          aria-label="Filtrar por estado"
        >
          <option value="all">Todos os estados</option>
          <option value="online">Online</option>
          <option value="working">Trabalhando</option>
          <option value="idle">Parado</option>
          <option value="offline">Offline</option>
          <option value="error">Erro</option>
        </select>
      </div>
      
      <div ref={parentRef} className="h-[500px] overflow-auto scrollbar-thin rounded-xl border border-slate-200/50 dark:border-slate-700/50">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>
                <div className="flex items-center gap-2">Agente</div>
              </TableHead>
              <TableHead className="hidden md:table-cell" onClick={() => handleSort('model')} style={{ cursor: 'pointer' }}>Modelo/Provedor</TableHead>
              <TableHead className="w-28" onClick={() => handleSort('state')} style={{ cursor: 'pointer' }}>Estado</TableHead>
              <TableHead className="hidden lg:table-cell" onClick={() => handleSort('currentTask')} style={{ cursor: 'pointer' }}>Tarefa Atual</TableHead>
              <TableHead className="hidden xl:table-cell" onClick={() => handleSort('projectSlug')} style={{ cursor: 'pointer' }}>Projeto</TableHead>
              <TableHead className="w-36 whitespace-nowrap text-right">Última Atividade</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paddingTop > 0 && (
              <tr aria-hidden="true"><td colSpan={6} style={{ height: paddingTop, padding: 0 }} /></tr>
            )}
            {virtualItems.map((virtualRow) => {
                const agent = filteredAgents[virtualRow.index]
                const Icon = stateIcons[agent.state] || Icons.HelpCircle
                return (
                  <TableRow
                    key={agent.id}
                    style={{ height: `${virtualRow.size}px` }}
                    onClick={() => onAgentClick(agent.id)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    tabIndex={0}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onAgentClick(agent.id) }}
                  >
                    <TableCell className="px-3">
                      <div className="flex items-center gap-2">
                        <div className={clsx(
                          'flex h-8 w-8 items-center justify-center rounded-lg shrink-0',
                          agent.state === 'online' && 'bg-success-100 dark:bg-success-900/30',
                          agent.state === 'working' && 'bg-primary-100 dark:bg-primary-900/30',
                          agent.state === 'idle' && 'bg-slate-100 dark:bg-slate-800',
                          agent.state === 'offline' && 'bg-slate-100 dark:bg-slate-800',
                          agent.state === 'error' && 'bg-danger-100 dark:bg-danger-900/30',
                        )}>
                          <Icon className={clsx('h-4 w-4', getStatusColor(agent.state))} aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{agent.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{agent.model}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-slate-600 dark:text-slate-400">
                      {agent.provider}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" size="sm" className={clsx(getStatusBadge(agent.state), 'gap-1')}>
                        <span className={clsx('relative', getStatusColor(agent.state))} aria-hidden="true">
                          {agent.state === 'online' && '●'}
                          {agent.state === 'working' && '◆'}
                          {agent.state === 'idle' && '◆'}
                          {agent.state === 'offline' && '■'}
                          {agent.state === 'error' && '!'}
                        </span>
                        {getStatusLabel(agent.state)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-slate-600 dark:text-slate-400 truncate max-w-[160px]">
                      {agent.currentTask || '—'}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap max-w-[140px] truncate">
                      {agent.projectSlug || '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                      {formatRelativeTime(agent.lastResponse)}
                    </TableCell>
                  </TableRow>
                )
              })}
            {paddingBottom > 0 && (
              <tr aria-hidden="true"><td colSpan={6} style={{ height: paddingBottom, padding: 0 }} /></tr>
            )}
          </TableBody>
        </Table>
        {filteredAgents.length === 0 && (
          <div className="flex h-full items-center justify-center text-slate-500 dark:text-slate-400">
            Nenhum agente encontrado
          </div>
        )}
      </div>
    </div>
  )
}