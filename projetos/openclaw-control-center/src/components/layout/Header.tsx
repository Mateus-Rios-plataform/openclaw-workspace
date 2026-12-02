import { useEffect, useState } from 'react'
import { twMerge } from 'tailwind-merge'
import { useLocation } from 'react-router-dom'
import { useTheme, useSidebar } from '@/app/providers'
import { navigation } from '@/app/routes'
import * as Icons from 'lucide-react'

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return (
    <span id="clock" className="tabular-nums" aria-live="off">
      {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
    </span>
  )
}

export function Header() {
  const { darkMode, toggleDarkMode } = useTheme()
  const { collapsed, toggleCollapsed } = useSidebar()
  const { pathname } = useLocation()
  const section = navigation.find(item => item.path === pathname)?.label ?? 'OpenClaw Control Center'
  
  return (
    <header
      className={twMerge(
        'fixed top-0 right-0 z-30 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50 transition-all duration-300',
        'flex items-center justify-between px-4',
        collapsed ? 'left-0 lg:left-16' : 'left-0 lg:left-64'
      )}
      role="banner"
    >
      <div className="flex min-w-0 items-center gap-4">
        <button
          onClick={toggleCollapsed}
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <Icons.Menu className="h-5 w-5" /> : <Icons.X className="h-5 w-5" />}
        </button>
        <p className="min-w-0 text-sm font-medium text-slate-500 dark:text-slate-400 truncate max-w-xs">
          {section}
        </p>
      </div>
      
      <div className="flex shrink-0 items-center gap-2">
        <span
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-warning-500/40 bg-warning-100 px-2.5 py-1 text-xs font-semibold text-warning-800 dark:bg-warning-900/30 dark:text-warning-300"
          title="Todos os números e estados exibidos são fictícios (front-end sem back-end)"
        >
          <Icons.FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          Dados simulados
        </span>
        <button
          onClick={toggleDarkMode}
          className={twMerge(
            'flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
            'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
            'hover:bg-slate-100 dark:hover:bg-slate-800',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50'
          )}
          aria-label={darkMode ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
          aria-pressed={darkMode}
        >
          {darkMode ? <Icons.Sun className="h-5 w-5" /> : <Icons.Moon className="h-5 w-5" />}
        </button>
        
        <div className="hidden sm:flex h-8 w-px bg-slate-200 dark:bg-slate-700" />
        
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-600 dark:text-slate-400">
          <Clock />
        </div>
      </div>
    </header>
  )
}