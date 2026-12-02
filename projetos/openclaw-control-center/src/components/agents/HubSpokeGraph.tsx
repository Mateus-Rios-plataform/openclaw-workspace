import { useEffect, useMemo, useRef, useState } from 'react'
import Graph from 'react-force-graph-2d'
import { Card } from '@/components/ui'
import { Badge } from '@/components/ui'
import type { Agent, AgentState, HubSpokeEdge } from '@/types'
import { clsx } from 'clsx'
import { getStatusLabel } from '@/utils/format'

interface HubSpokeGraphProps {
  nodes: Agent[]
  edges: HubSpokeEdge[]
}

const agentColors: Record<string, string> = {
  orchestrator: '#3b82f6',
  architect: '#8b5cf6',
  coder: '#10b981',
  'cli-runner': '#f59e0b',
  'ui-vision': '#ec4899',
  'tdd-tester': '#6366f1',
  'vault-local': '#14b8a6',
  researcher: '#f97316',
  'docs-writer': '#84cc16',
}

const stateColors: Record<AgentState, string> = {
  online: '#10b981',
  working: '#3b82f6',
  idle: '#64748b',
  offline: '#94a3b8',
  error: '#f43f5e',
}

export function HubSpokeGraph({ nodes, edges }: HubSpokeGraphProps) {
  const graphData = useMemo(() => {
    const orchestrator = nodes.find(n => n.id === 'orchestrator')
    const spokes = nodes.filter(n => n.id !== 'orchestrator')
    
    const graphNodes = [
      ...(orchestrator ? [{
        id: orchestrator.id,
        name: orchestrator.name,
        color: agentColors[orchestrator.id] || '#64748b',
        size: 30,
        isCenter: true,
        state: orchestrator.state,
        val: 30,
        x: 0,
        y: 0,
        fx: 0,
        fy: 0,
      }] : []),
      ...spokes.map((agent, i) => ({
        id: agent.id,
        name: agent.name,
        color: agentColors[agent.id] || '#64748b',
        size: 20,
        isCenter: false,
        state: agent.state,
        val: 20,
        x: Math.cos((i / spokes.length) * 2 * Math.PI) * 150,
        y: Math.sin((i / spokes.length) * 2 * Math.PI) * 150,
        fx: Math.cos((i / spokes.length) * 2 * Math.PI) * 150,
        fy: Math.sin((i / spokes.length) * 2 * Math.PI) * 150,
      })),
    ]
    
    const graphLinks = edges.map(edge => ({
      source: edge.from,
      target: edge.to,
      type: edge.type,
      active: edge.active || false,
      color: edge.active ? '#3b82f6' : '#94a3b8',
      width: edge.active ? 3 : 1.5,
    }))
    
    return { nodes: graphNodes, links: graphLinks }
  }, [nodes, edges])
  
  const [highlightedNode, setHighlightedNode] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const graphRef = useRef<any>(null)
  const [size, setSize] = useState({ width: 400, height: 300 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setSize({ width: Math.max(200, el.clientWidth), height: Math.max(200, el.clientHeight) })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Enquadra todos os nós sempre que o tamanho do container muda.
  useEffect(() => {
    const id = window.setTimeout(() => graphRef.current?.zoomToFit(200, 48), 150)
    return () => window.clearTimeout(id)
  }, [size.width, size.height, graphData])
  
  return (
    <Card variant="glass" padding="none" className="flex h-[30rem] flex-col overflow-hidden">
      <div className="shrink-0 p-4 border-b border-slate-200/50 dark:border-slate-700/50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Grafo Hub-and-Spoke</h2>
          <Badge variant="outline" size="sm">{nodes.length} nós · {edges.length} arestas</Badge>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {Object.entries(agentColors).map(([id, color]) => {
            const node = nodes.find(n => n.id === id)
            if (!node) return null
            return (
              <span key={id} className={clsx('flex items-center gap-1 px-2 py-1 rounded-full', highlightedNode === id ? 'ring-2 ring-primary-500' : '')}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-slate-600 dark:text-slate-400">{node.name}</span>
                <Badge variant="outline" size="sm" className="px-1.5 py-0.5" style={{ borderColor: stateColors[node.state], color: stateColors[node.state] }}>
                  {getStatusLabel(node.state)}
                </Badge>
              </span>
            )
          })}
        </div>
      </div>
      <div ref={containerRef} className="relative min-h-0 w-full flex-1 overflow-hidden" style={{ background: 'transparent' }}>
        <Graph
          ref={graphRef}
          // react-force-graph tipa os nós como NodeObject genérico; os nossos carregam campos extras.
          graphData={graphData as any}
          width={size.width}
          height={size.height}
          backgroundColor="transparent"
          nodeAutoColorBy="color"
          nodeLabel="name"
          nodeVal="val"
          nodeCanvasObject={customNode}
          nodeCanvasObjectMode="replace"
          linkCanvasObject={customLink}
          linkCanvasObjectMode="replace"
          linkWidth="width"
          linkColor="color"
          d3AlphaDecay={0.02}
          d3VelocityDecay={0.4}
          warmupTicks={0}
          cooldownTicks={0}
          d3AlphaMin={0.001}
          onEngineStop={() => graphRef.current?.zoomToFit(200, 48)}
          onNodeClick={node => setHighlightedNode(node ? String(node.id) : null)}
          onBackgroundClick={() => setHighlightedNode(null)}
        />
      </div>
    </Card>
  )
}

function customNode(node: any, ctx: CanvasRenderingContext2D) {
  const { x, y, size, color, isCenter, state } = node
  const highlight = node.__highlighted
  
  ctx.beginPath()
  ctx.arc(x, y, size, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
  
  if (highlight) {
    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  
  if (isCenter) {
    ctx.beginPath()
    ctx.arc(x, y, size + 4, 0, 2 * Math.PI)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.setLineDash([8, 4])
    ctx.stroke()
    ctx.setLineDash([])
  }
  
  // State indicator ring
  ctx.beginPath()
  ctx.arc(x, y, size + 2, 0, 2 * Math.PI)
  ctx.strokeStyle = stateColors[state as AgentState] || '#94a3b8'
  ctx.lineWidth = 2
  ctx.stroke()
  
  // Label
  ctx.font = '11px Inter, system-ui, sans-serif'
  ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#e2e8f0' : '#1e293b'
  ctx.textAlign = 'center'
  ctx.fillText(node.name, x, y + size + 14)
}

function customLink(link: any, ctx: CanvasRenderingContext2D) {
  const { source, target, active, color, width } = link
  
  ctx.beginPath()
  ctx.moveTo(source.x, source.y)
  ctx.lineTo(target.x, target.y)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  
  if (active) {
    ctx.setLineDash([4, 4])
    ctx.lineDashOffset = Date.now() / 200
  }
  
  ctx.stroke()
  ctx.setLineDash([])
  
  // Arrow head
  const angle = Math.atan2(target.y - source.y, target.x - source.x)
  const headLen = 8
  const radius = (target.size ?? 20) + 4
  const tipX = target.x - radius * Math.cos(angle)
  const tipY = target.y - radius * Math.sin(angle)
  ctx.beginPath()
  ctx.moveTo(tipX, tipY)
  ctx.lineTo(tipX - headLen * Math.cos(angle - Math.PI / 6), tipY - headLen * Math.sin(angle - Math.PI / 6))
  ctx.moveTo(tipX, tipY)
  ctx.lineTo(tipX - headLen * Math.cos(angle + Math.PI / 6), tipY - headLen * Math.sin(angle + Math.PI / 6))
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}