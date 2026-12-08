import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, MessageSquare } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type { Order, SupportTicket, TicketCategory } from '../types/agriconnect'
import {
  EmptyState,
  ErrorBanner,
  Field,
  SectionEyebrow,
  SkeletonRows,
  StatusTag,
  SuccessBanner,
} from '../components/ui/Primitives'

const TICKET_CATEGORIES: TicketCategory[] = [
  'Order dispute',
  'Transport delay',
  'Verification',
  'Payment & pricing',
  'Technical issue',
  'Other',
]

export function SupportPage() {
  const { user, loading: authLoading } = useAuth()
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [category, setCategory] = useState<TicketCategory>('Order dispute')
  const [orderId, setOrderId] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function loadSupportData() {
    if (!user || !isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const [ticketsRes, ordersRes] = await Promise.all([
      supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('id, order_number, listing_title')
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    if (ticketsRes.error) setError(ticketsRes.error.message)
    else setTickets((ticketsRes.data as SupportTicket[]) ?? [])

    if (!ordersRes.error) setOrders((ordersRes.data as Order[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading) {
      void loadSupportData()
    }
  }, [authLoading, user?.id])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!user) return
    setError(null)
    setNotice(null)

    if (!subject.trim() || !message.trim()) {
      setError('Enter both a subject line and a clear description of the issue.')
      return
    }

    setSubmitting(true)
    const supabase = getSupabaseClient()
    const { error: insertErr } = await supabase.from('support_tickets').insert({
      user_id: user.id,
      order_id: orderId || null,
      category,
      subject: subject.trim(),
      message: message.trim(),
    })
    setSubmitting(false)

    if (insertErr) {
      setError(insertErr.message)
      return
    }

    setSubject('')
    setMessage('')
    setOrderId('')
    setNotice('Support case logged. Administrators will review and respond directly in this ledger.')
    await loadSupportData()
  }

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="border-b border-[#BFA98D] pb-6">
        <SectionEyebrow index="SUP" label="Resolution desk" />
        <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
          Support & disputes
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#2E3A2F]">
          Report quality discrepancies, freight delays, or verification questions tied
          directly to an AgriConnect order.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-4 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="col-span-4 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#BFA98D] pb-4">
            <MessageSquare className="size-5 text-[#C96F4F]" aria-hidden="true" />
            <h2 className="font-display text-2xl text-[#2E3A2F]">Open a support case</h2>
          </div>

          {!user ? (
            <div className="mt-6">
              <EmptyState
                title="Sign in to submit a case"
                description="Cases are bound to your account and optional order ID so administrators can verify trade custody."
                actionLabel="Sign in"
                actionTo="/login"
              />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {error && <ErrorBanner message={error} />}
              {notice && <SuccessBanner message={notice} />}

              <Field label="Category *">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TicketCategory)}
                  className="input-field"
                >
                  {TICKET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </Field>

              <Field label="Related order (optional)">
                <select
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="input-field"
                >
                  <option value="">General account inquiry</option>
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.order_number} — {ord.listing_title}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Subject *">
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of the issue"
                  className="input-field"
                />
              </Field>

              <Field label="Details *">
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Include dates, weight notes, or inspection findings..."
                  className="input-field resize-y"
                />
              </Field>

              <button type="submit" disabled={submitting} className="btn-accent w-full">
                {submitting ? 'Submitting case...' : 'Submit support ticket'}
                <ArrowRight className="size-5" aria-hidden="true" />
              </button>
            </form>
          )}
        </div>

        <div className="col-span-4 lg:col-span-7">
          <h2 className="border-b border-[#BFA98D] pb-3 font-display text-2xl text-[#2E3A2F]">
            Your case ledger
          </h2>
          <div className="mt-4">
            {authLoading || loading ? (
              <SkeletonRows rows={3} />
            ) : !user ? (
              <EmptyState
                title="Case history hidden while signed out"
                description="Sign in to view open tickets and administrator responses."
              />
            ) : tickets.length > 0 ? (
              <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                {tickets.map((t) => (
                  <article key={t.id} className="space-y-2 py-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F]">
                        {t.category} · {formatShortDate(t.created_at)}
                      </span>
                      <StatusTag status={t.status} />
                    </div>
                    <h3 className="font-display text-2xl text-[#2E3A2F]">{t.subject}</h3>
                    <p className="text-sm leading-6 text-[#2E3A2F]">{t.message}</p>
                    {t.admin_reply && (
                      <div className="mt-3 border-l-2 border-[#C96F4F] bg-[#D9C9B2]/55 px-4 py-3 text-sm text-[#2E3A2F]">
                        <p className="text-xs font-semibold uppercase tracking-[0.08em]">
                          Admin response
                        </p>
                        <p className="mt-1">{t.admin_reply}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No support cases filed"
                description="If you need help with verification, grading, or transit, submit a ticket using the form."
              />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
