'use client'

import { useMemo } from 'react'
import { Card } from '@/components/ui'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Line,
  BarChart,
  Bar,
  ComposedChart,
} from 'recharts'
import { formatTokens } from '@/utils/format'
import type { TimeSeriesPoint } from '@/types'
import { useState } from 'react'

interface TimeSeriesChartsProps {
  hourlyData: TimeSeriesPoint[]
  dailyData: TimeSeriesPoint[]
  byAgentData: Record<string, TimeSeriesPoint[]>
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#84cc16', '#8b5cf6']

export function TimeSeriesCharts({ hourlyData, dailyData, byAgentData }: TimeSeriesChartsProps) {
  const [viewMode, setViewMode] = useState<'stacked' | 'grouped'>('stacked')
  const [selectedAgent, setSelectedAgent] = useState<string | 'all'>('all')
  
  const agents = useMemo(() => Object.keys(byAgentData), [byAgentData])
  
  const visibleAgents = useMemo(
    () => (selectedAgent === 'all' ? agents : agents.filter(agent => agent === selectedAgent)),
    [agents, selectedAgent]
  )
  
  const chartData = useMemo(() => {
    return hourlyData.map(point => ({
      time: new Date(point.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      timestamp: point.timestamp,
      ...Object.fromEntries(
        visibleAgents.map(agent => [agent, byAgentData[agent].find(p => p.timestamp === point.timestamp)?.value ?? 0])
      ),
    }))
  }, [hourlyData, byAgentData, visibleAgents])
  
  const dailyChartData = useMemo(() => dailyData.map(point => ({
    date: new Date(point.timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    value: point.value,
  })), [dailyData])
  
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload) return null
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 shadow-xl">
        <p className="font-medium text-slate-900 dark:text-slate-100 mb-2">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} className="text-sm flex items-center gap-2" style={{ color: entry.color }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}: {formatTokens(entry.value)}
          </p>
        ))}
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      <Card variant="glass" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tokens por Hora (24h)</h2>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={viewMode === 'stacked'}
                onChange={e => setViewMode(e.target.checked ? 'stacked' : 'grouped')}
                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              Empilhado
            </label>
            <select
              value={selectedAgent}
              onChange={e => setSelectedAgent(e.target.value)}
              className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">Todos os agentes</option>
              {agents.map(agent => (
                <option key={agent} value={agent}>{agent}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'stacked' ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  {agents.map((agent, i) => (
                    <linearGradient key={agent} id={`color-${agent}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} interval={selectedAgent === 'all' ? 2 : 1} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={formatTokens} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                {visibleAgents.map(agent => (
                  <Area
                    key={agent}
                    type="monotone"
                    dataKey={agent}
                    stackId="1"
                    stroke={COLORS[agents.indexOf(agent) % COLORS.length]}
                    fill={`url(#color-${agent})`}
                    name={agent}
                  />
                ))}
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} interval={selectedAgent === 'all' ? 2 : 1} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={formatTokens} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                {visibleAgents.map(agent => (
                  <Bar key={agent} dataKey={agent} fill={COLORS[agents.indexOf(agent) % COLORS.length]} name={agent} radius={[4, 4, 0, 0]} />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>
      
      <Card variant="glass" padding="md">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Tokens por Dia (30d)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={formatTokens} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} activeDot={{ r: 6 }} name="Total" />
              <Bar dataKey="value" fill="#3b82f6" fillOpacity={0.3} radius={[4, 4, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}