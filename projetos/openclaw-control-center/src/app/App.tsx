import { RouterProvider } from 'react-router-dom'
import { createBrowserRouter } from 'react-router-dom'
import { routes } from './routes'
import { PageContainer } from '@/components/layout'

const router = createBrowserRouter([
  {
    element: <PageContainer />,
    children: routes,
  },
])

export default function App() {
  return <RouterProvider router={router} />
}