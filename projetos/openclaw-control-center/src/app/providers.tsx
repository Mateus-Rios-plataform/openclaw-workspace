import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface ThemeContextType {
  darkMode: boolean
  toggleDarkMode: () => void
  setDarkMode: (value: boolean) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('darkMode')
      if (stored !== null) return JSON.parse(stored) as boolean
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })
  
  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove(darkMode ? 'light' : 'dark')
    root.classList.add(darkMode ? 'dark' : 'light')
    localStorage.setItem('darkMode', JSON.stringify(darkMode))
  }, [darkMode])
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => {
      const stored = localStorage.getItem('darkMode')
      if (stored === null) {
        setDarkMode(e.matches)
      }
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])
  
  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode: () => setDarkMode(d => !d), setDarkMode }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}

export const DESKTOP_BREAKPOINT = 1024

interface SidebarContextType {
  collapsed: boolean
  toggleCollapsed: () => void
  setCollapsed: (value: boolean) => void
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined)

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      // Em telas pequenas a barra lateral é uma gaveta: começa fechada.
      if (window.innerWidth < DESKTOP_BREAKPOINT) return true
      return localStorage.getItem('sidebarCollapsed') === 'true'
    }
    return false
  })
  
  useEffect(() => {
    if (window.innerWidth >= DESKTOP_BREAKPOINT) {
      localStorage.setItem('sidebarCollapsed', JSON.stringify(collapsed))
    }
  }, [collapsed])
  
  return (
    <SidebarContext.Provider value={{ collapsed, toggleCollapsed: () => setCollapsed(c => !c), setCollapsed }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  const context = useContext(SidebarContext)
  if (!context) throw new Error('useSidebar must be used within SidebarProvider')
  return context
}

interface DetailPanelContextType {
  open: boolean
  content: ReactNode | null
  openPanel: (content: ReactNode) => void
  closePanel: () => void
}

const DetailPanelContext = createContext<DetailPanelContextType | undefined>(undefined)

export function DetailPanelProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState<ReactNode | null>(null)
  
  const openPanel = (newContent: ReactNode) => {
    setContent(newContent)
    setOpen(true)
  }
  
  const closePanel = () => {
    setOpen(false)
    setContent(null)
  }
  
  return (
    <DetailPanelContext.Provider value={{ open, content, openPanel, closePanel }}>
      {children}
    </DetailPanelContext.Provider>
  )
}

export function useDetailPanel() {
  const context = useContext(DetailPanelContext)
  if (!context) throw new Error('useDetailPanel must be used within DetailPanelProvider')
  return context
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <DetailPanelProvider>
          {children}
        </DetailPanelProvider>
      </SidebarProvider>
    </ThemeProvider>
  )
}