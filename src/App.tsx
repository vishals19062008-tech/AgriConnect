import { AuthProvider } from './lib/auth'
import { RouterProvider, useRouter } from './lib/router'
import { Layout } from './components/ui/Layout'
import { EmptyState } from './components/ui/Primitives'
import { HomePage } from './pages/HomePage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { MarketplacePage } from './pages/MarketplacePage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { FarmerDashboardPage } from './pages/FarmerDashboardPage'
import { BuyerDashboardPage } from './pages/BuyerDashboardPage'
import { OrdersPage } from './pages/OrdersPage'
import { TransportPage } from './pages/TransportPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { SupportPage } from './pages/SupportPage'
import { AdminPage } from './pages/AdminPage'

function AppRoutes() {
  const { pathname } = useRouter()

  let page = <HomePage />

  if (pathname === '/' || pathname === '') {
    page = <HomePage />
  } else if (pathname === '/marketplace') {
    page = <MarketplacePage />
  } else if (pathname.startsWith('/product/')) {
    const id = pathname.slice('/product/'.length).split('/')[0]
    page = <ProductDetailPage listingId={id} />
  } else if (pathname === '/login') {
    page = <LoginPage />
  } else if (pathname === '/register') {
    page = <RegisterPage />
  } else if (pathname === '/farmer') {
    page = <FarmerDashboardPage />
  } else if (pathname === '/buyer') {
    page = <BuyerDashboardPage />
  } else if (pathname === '/orders') {
    page = <OrdersPage />
  } else if (pathname === '/transport') {
    page = <TransportPage />
  } else if (pathname === '/notifications') {
    page = <NotificationsPage />
  } else if (pathname === '/support') {
    page = <SupportPage />
  } else if (pathname === '/admin') {
    page = <AdminPage />
  } else {
    page = (
      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10">
        <EmptyState
          title="Page not found"
          description="The requested route does not exist on AgriConnect."
          actionLabel="Return home"
          actionTo="/"
        />
      </section>
    )
  }

  return <Layout>{page}</Layout>
}

export function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  )
}

export default App
