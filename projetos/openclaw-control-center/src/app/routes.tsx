import { lazy, Suspense } from 'react'
import { RouteObject } from 'react-router-dom'
import { Skeleton } from '@/components/ui/Skeleton'

const Home = lazy(() => import('@/pages/Home').then(m => ({ default: m.Home })))
const Agents = lazy(() => import('@/pages/Agents').then(m => ({ default: m.Agents })))
const Tokens = lazy(() => import('@/pages/Tokens').then(m => ({ default: m.Tokens })))
const Projects = lazy(() => import('@/pages/Projects').then(m => ({ default: m.Projects })))
const Logs = lazy(() => import('@/pages/Logs').then(m => ({ default: m.Logs })))

function PageSkeleton() {
  return (
    <div className="p-6 space-y-6 animate-pulse">
      <Skeleton className="h-8 w-1/4 rounded-xl" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  )
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: (
      <Suspense fallback={<PageSkeleton />}>
        <Home />
      </Suspense>
    ),
  },
  {
    path: '/agents',
    element: (
      <Suspense fallback={<PageSkeleton />}>
        <Agents />
      </Suspense>
    ),
  },
  {
    path: '/tokens',
    element: (
      <Suspense fallback={<PageSkeleton />}>
        <Tokens />
      </Suspense>
    ),
  },
  {
    path: '/projects',
    element: (
      <Suspense fallback={<PageSkeleton />}>
        <Projects />
      </Suspense>
    ),
  },
  {
    path: '/logs',
    element: (
      <Suspense fallback={<PageSkeleton />}>
        <Logs />
      </Suspense>
    ),
  },
]

export const navigation = [
  { path: '/', label: 'Visão Geral', icon: 'layout-dashboard' },
  { path: '/agents', label: 'Agentes', icon: 'cpu' },
  { path: '/tokens', label: 'Tokens', icon: 'chart-bar' },
  { path: '/projects', label: 'Projetos', icon: 'folder-kanban' },
  { path: '/logs', label: 'Logs', icon: 'terminal' },
] as const