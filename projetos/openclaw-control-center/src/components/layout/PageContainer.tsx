import { twMerge } from 'tailwind-merge'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { DetailPanel } from './DetailPanel'
import { useSidebar } from '@/app/providers'

export function PageContainer() {
  const { collapsed, setCollapsed } = useSidebar()
  
  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark">
      <Sidebar />
      {!collapsed && (
        <div
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm lg:hidden"
          onClick={() => setCollapsed(true)}
          aria-hidden="true"
        />
      )}
      <Header />
      <main
        className={twMerge(
          'min-h-screen pt-16 transition-[padding] duration-300',
          'overflow-x-hidden',
          collapsed ? 'lg:pl-16' : 'lg:pl-64'
        )}
        id="main-content"
        role="main"
      >
        <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
      <DetailPanel />
    </div>
  )
}
