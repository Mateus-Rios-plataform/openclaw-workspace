import { twMerge } from 'tailwind-merge'
import { NavLink, useLocation } from 'react-router-dom'
import { useSidebar, DESKTOP_BREAKPOINT } from '@/app/providers'
import { navigation } from '@/app/routes'
import * as Icons from 'lucide-react'
import { type ReactNode } from 'react'

const iconMap: Record<string, ReactNode> = {
  'layout-dashboard': <Icons.LayoutDashboard className="h-5 w-5" />,
  cpu: <Icons.Cpu className="h-5 w-5" />,
  'chart-bar': <Icons.BarChart2 className="h-5 w-5" />,
  'folder-kanban': <Icons.FolderKanban className="h-5 w-5" />,
  terminal: <Icons.Terminal className="h-5 w-5" />,
  chevronLeft: <Icons.ChevronLeft className="h-5 w-5" />,
  chevronRight: <Icons.ChevronRight className="h-5 w-5" />,
  menu: <Icons.Menu className="h-5 w-5" />,
  x: <Icons.X className="h-5 w-5" />,
}

export function Sidebar() {
  const { collapsed, toggleCollapsed, setCollapsed } = useSidebar()
  const location = useLocation()
  
  return (
    <aside
      className={twMerge(
        'fixed left-0 top-0 z-40 h-full w-64 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/50 dark:border-slate-700/50 transition-all duration-300 ease-out',
        'flex flex-col',
        collapsed ? '-translate-x-full lg:translate-x-0 lg:w-16' : 'translate-x-0 lg:w-64'
      )}
      aria-label="Navegação principal"
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200/50 dark:border-slate-700/50">
        {!collapsed && (
          <div className="flex min-w-0 flex-1 items-center gap-3 pr-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-600">
              <Icons.Cpu className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">OpenClaw</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Control Center</p>
            </div>
          </div>
        )}
        <button
          onClick={toggleCollapsed}
          className={twMerge(
            'hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
            'hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors',
            collapsed && 'ml-auto'
          )}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
          aria-expanded={!collapsed}
        >
          {collapsed ? iconMap.chevronRight : iconMap.chevronLeft}
        </button>
      </div>
      
      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Menu de navegação">
        {navigation.map((item) => {
          const Icon = iconMap[item.icon] as ReactNode
          const isActive = location.pathname === item.path
          
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive: active }) => twMerge(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50',
                active
                  ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800',
                collapsed && 'justify-center px-2'
              )}
              onClick={() => { if (window.innerWidth < DESKTOP_BREAKPOINT) setCollapsed(true) }}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
            >
              <span className="flex-shrink-0" aria-hidden="true">{Icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>
      
      <div className="p-3 border-t border-slate-200/50 dark:border-slate-700/50">
        {!collapsed && (
          <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
            v1.0.0 · <span className="font-mono">openclaw-control-center</span>
          </div>
        )}
      </div>
    </aside>
  )
}