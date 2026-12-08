import { useEffect, useMemo, useState } from 'react'
import { Truck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type { Order, OrderStatus } from '../types/agriconnect'
import {
  EmptyState,
  ErrorBanner,
  SectionEyebrow,
  SkeletonRows,
  StatusTag,
  SuccessBanner,
} from '../components/ui/Primitives'

const STATUS_FILTERS: ('all' | OrderStatus)[] = [
  'all',
  'pending',
  'confirmed',
  'ready_for_pickup',
  'in_transit',
  'delivered',
  'cancelled',
]

export function OrdersPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | OrderStatus>('all')

  async function loadOrders() {
    if (!user || !isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const { data, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
      setLoading(false)
      return
    }
    setOrders((data as Order[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading) {
      void loadOrders()
    }
  }, [authLoading, user?.id])

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    const channel = supabase
      .channel(`orders:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void loadOrders()
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user?.id])

  const filtered = useMemo(
    () => (filter === 'all' ? orders : orders.filter((item) => item.status === filter)),
    [filter, orders],
  )

  async function updateStatus(order: Order, nextStatus: OrderStatus) {
    setError(null)
    setNotice(null)
    const supabase = getSupabaseClient()
    const { error: updateErr } = await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', order.id)

    if (updateErr) {
      setError(updateErr.message)
      return
    }
    setNotice(`Order ${order.order_number} updated to ${nextStatus.replace(/_/g, ' ')}.`)
    await loadOrders()
  }

  async function createDispatchJob(order: Order) {
    if (!user) return
    setError(null)
    setNotice(null)
    const supabase = getSupabaseClient()
    const pickupLoc = profile
      ? `${profile.district || 'Origin'}, ${profile.state || ''}`.replace(/,\s*$/, '')
      : 'Origin farm'

    const { error: jobErr } = await supabase.from('transport_jobs').insert({
      order_id: order.id,
      farmer_id: order.farmer_id,
      buyer_id: order.buyer_id,
      pickup_location: pickupLoc,
      dropoff_location: `${order.delivery_district}, ${order.delivery_state}`,
      cargo_summary: `${order.listing_title} (${order.quantity} ${order.unit})`,
      status: 'open',
    })

    if (jobErr) {
      setError(jobErr.message)
      return
    }
    setNotice(`Transport job posted for order ${order.order_number}.`)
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
          title="Sign in to view your orders ledger"
          description="Row Level Security restricts order visibility to the buyer, farmer, assigned transporter, and platform administrators."
          actionLabel="Sign in"
          actionTo="/login"
        />
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="border-b border-[#BFA98D] pb-6">
        <SectionEyebrow index="ORD" label="Trade custody" />
        <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
          Orders ledger
        </h1>
        <p className="mt-2 text-sm text-[#2E3A2F]">
          Real-time order records across confirmation, pickup readiness, and final
          delivery.
        </p>

        <div className="mt-6 flex flex-wrap gap-1.5" role="group" aria-label="Filter orders by status">
          {STATUS_FILTERS.map((st) => {
            const active = filter === st
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                aria-pressed={active}
                className={`rounded-[2px] border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] transition-colors duration-150 ${
                  active
                    ? 'border-[#2E3A2F] bg-[#2E3A2F] text-[#F8F6EE]'
                    : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F] hover:bg-[#D9C9B2]'
                }`}
              >
                {st.replace(/_/g, ' ')}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} onRetry={loadOrders} />
        </div>
      )}
      {notice && (
        <div className="mt-6">
          <SuccessBanner message={notice} />
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <SkeletonRows rows={5} />
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto rounded-[2px] border border-[#BFA98D] bg-[#F8F6EE]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#BFA98D] bg-[#2E3A2F] text-xs uppercase tracking-[0.1em] text-[#F8F6EE]">
                  <th className="px-4 py-3 font-semibold">Order ID</th>
                  <th className="px-4 py-3 font-semibold">Produce & Qty</th>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#BFA98D]">
                {filtered.map((order) => {
                  const isFarmer = user.id === order.farmer_id
                  const isBuyer = user.id === order.buyer_id
                  return (
                    <tr key={order.id} className="align-top hover:bg-[#D9C9B2]/35">
                      <td className="px-4 py-4 tabular-nums">
                        <span className="font-semibold text-[#2E3A2F]">{order.order_number}</span>
                        <span className="block text-xs text-[#2E3A2F]">
                          {formatShortDate(order.created_at)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="font-semibold text-[#2E3A2F]">{order.listing_title}</span>
                        <span className="block text-xs text-[#2E3A2F] tabular-nums">
                          {order.quantity} {order.unit} × {formatINR(order.unit_price)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#2E3A2F]">
                        <span className="font-medium">{order.delivery_district}, {order.delivery_state}</span>
                        <span className="block">{order.delivery_address}</span>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold tabular-nums text-[#2E3A2F]">
                        {formatINR(order.total_amount)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusTag status={order.status} />
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {isFarmer && order.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateStatus(order, 'confirmed')}
                                className="btn-forest min-h-[34px] px-2.5 py-1 text-xs"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => updateStatus(order, 'cancelled')}
                                className="btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {isFarmer && order.status === 'confirmed' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateStatus(order, 'ready_for_pickup')}
                                className="btn-forest min-h-[34px] px-2.5 py-1 text-xs"
                              >
                                Ready for pickup
                              </button>
                              <button
                                type="button"
                                onClick={() => createDispatchJob(order)}
                                className="btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
                              >
                                <Truck className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                                Dispatch
                              </button>
                            </>
                          )}
                          {isBuyer && order.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(order, 'cancelled')}
                              className="btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
                            >
                              Cancel order
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No orders match this filter"
            description="Orders placed by buyers or received by farmers appear here with live status updates."
            actionLabel="Browse marketplace"
            actionTo="/marketplace"
          />
        )}
      </div>
    </section>
  )
}
