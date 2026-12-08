import { useEffect, useState } from 'react'
import { ArrowRight, BookmarkMinus, MapPin } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Link } from '../lib/router'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type { Listing, Order } from '../types/agriconnect'
import {
  EmptyState,
  ErrorBanner,
  SectionEyebrow,
  SkeletonRows,
  StatusTag,
} from '../components/ui/Primitives'

type SavedRow = {
  id: string
  listing_id: string
  listings: Listing | null
}

export function BuyerDashboardPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [savedRows, setSavedRows] = useState<SavedRow[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadBuyerData() {
    if (!user || !isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const [savedRes, ordersRes] = await Promise.all([
      supabase
        .from('saved_listings')
        .select('id, listing_id, listings(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('*')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false }),
    ])

    if (savedRes.error) setError(savedRes.error.message)
    else setSavedRows((savedRes.data as unknown as SavedRow[]) ?? [])

    if (!ordersRes.error) setOrders((ordersRes.data as Order[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading) {
      void loadBuyerData()
    }
  }, [authLoading, user?.id])

  async function removeSaved(id: string) {
    const supabase = getSupabaseClient()
    setSavedRows((prev) => prev.filter((row) => row.id !== id))
    await supabase.from('saved_listings').delete().eq('id', id)
  }

  if (authLoading) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <SkeletonRows rows={4} />
      </section>
    )
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <EmptyState
          title="Buyer workspace requires sign-in"
          description="Sign in or register as a wholesale buyer to track saved produce lots and manage active orders."
          actionLabel="Register as Buyer"
          actionTo="/register?role=buyer"
        />
      </section>
    )
  }

  const totalSpend = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0)
  const activeOrders = orders.filter(
    (o) => !['delivered', 'cancelled'].includes(o.status),
  ).length

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#BFA98D] pb-8 lg:flex-row lg:items-end">
        <div>
          <SectionEyebrow index="BYR" label="Buyer workspace" />
          <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
            {profile?.business_name || profile?.full_name || 'Buyer Desk'}
          </h1>
          <p className="mt-2 text-sm text-[#2E3A2F]">
            {profile?.district}, {profile?.state} · Role: {profile?.role ?? 'buyer'}
          </p>
        </div>

        <dl className="grid grid-cols-3 divide-x divide-[#BFA98D] rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]">
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Saved lots</dt>
            <dd className="mt-1 font-display text-2xl text-[#2E3A2F] tabular-nums">{savedRows.length}</dd>
          </div>
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Active orders</dt>
            <dd className="mt-1 font-display text-2xl text-[#C96F4F] tabular-nums">{activeOrders}</dd>
          </div>
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Order volume</dt>
            <dd className="mt-1 font-display text-2xl text-[#2E3A2F] tabular-nums">
              {formatINR(totalSpend)}
            </dd>
          </div>
        </dl>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} onRetry={loadBuyerData} />
        </div>
      )}

      <div className="mt-8 grid grid-cols-4 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Saved Watchlist */}
        <div className="col-span-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#BFA98D] pb-3">
            <h2 className="font-display text-2xl text-[#2E3A2F]">Saved watchlist</h2>
            <Link to="/marketplace" className="text-xs font-semibold underline decoration-[#C96F4F] underline-offset-4">
              Browse catalog →
            </Link>
          </div>

          <div className="mt-4">
            {loading ? (
              <SkeletonRows rows={3} />
            ) : savedRows.length > 0 ? (
              <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                {savedRows.map((row) => {
                  const lot = row.listings
                  if (!lot) return null
                  return (
                    <div key={row.id} className="flex items-center justify-between gap-4 py-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F]">
                          {lot.category} · {lot.grade}
                        </p>
                        <h3 className="mt-1 font-display text-xl text-[#2E3A2F]">
                          <Link to={`/product/${lot.id}`} className="hover:underline">
                            {lot.title}
                          </Link>
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#2E3A2F]">
                          <MapPin className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                          {lot.district}, {lot.state} · {formatINR(lot.price_per_unit)} / {lot.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link to={`/product/${lot.id}`} className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs">
                          Order
                          <ArrowRight className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeSaved(row.id)}
                          aria-label={`Remove ${lot.title} from saved lots`}
                          className="btn-secondary min-h-[36px] px-2.5 py-1.5 text-xs"
                        >
                          <BookmarkMinus className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                title="Watchlist is empty"
                description="Save produce lots from the marketplace to compare prices and reorder quickly."
                actionLabel="Explore marketplace"
                actionTo="/marketplace"
              />
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="col-span-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#BFA98D] pb-3">
            <h2 className="font-display text-2xl text-[#2E3A2F]">Recent orders</h2>
            <Link to="/orders" className="text-xs font-semibold underline decoration-[#C96F4F] underline-offset-4">
              View all orders →
            </Link>
          </div>

          <div className="mt-4">
            {loading ? (
              <SkeletonRows rows={3} />
            ) : orders.length > 0 ? (
              <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                {orders.slice(0, 6).map((order) => (
                  <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F] tabular-nums">
                        {order.order_number} · {formatShortDate(order.created_at)}
                      </p>
                      <h3 className="mt-1 font-display text-xl text-[#2E3A2F]">
                        {order.listing_title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#2E3A2F] tabular-nums">
                        {order.quantity} {order.unit} · {formatINR(order.total_amount)}
                      </p>
                    </div>
                    <StatusTag status={order.status} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No orders placed yet"
                description="Inspect an active listing in the marketplace to place your first wholesale order."
                actionLabel="Browse marketplace"
                actionTo="/marketplace"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
