import { useEffect, useState, type FormEvent } from 'react'
import { Check, Plus, ShieldCheck, Trash2, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type {
  Listing,
  MarketPrice,
  Order,
  Profile,
  SupportTicket,
  VerificationStatus,
} from '../types/agriconnect'
import {
  EmptyState,
  ErrorBanner,
  Field,
  SectionEyebrow,
  SkeletonRows,
  StatusTag,
  SuccessBanner,
} from '../components/ui/Primitives'

export function AdminPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [tab, setTab] = useState<'verification' | 'prices' | 'listings' | 'support' | 'orders'>('verification')

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [prices, setPrices] = useState<MarketPrice[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [commodity, setCommodity] = useState('')
  const [variety, setVariety] = useState('')
  const [category, setCategory] = useState('Grains')
  const [mandi, setMandi] = useState('')
  const [stateName, setStateName] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [modalPrice, setModalPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [unit, setUnit] = useState('quintal')
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})

  async function loadAdminData() {
    if (!user || profile?.role !== 'admin' || !isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const [pRes, mRes, lRes, tRes, oRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('market_prices').select('*').order('recorded_at', { ascending: false }),
      supabase.from('listings').select('*').order('created_at', { ascending: false }),
      supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(30),
    ])

    if (pRes.error) setError(pRes.error.message)
    else setProfiles((pRes.data as Profile[]) ?? [])

    if (!mRes.error) setPrices((mRes.data as MarketPrice[]) ?? [])
    if (!lRes.error) setListings((lRes.data as Listing[]) ?? [])
    if (!tRes.error) setTickets((tRes.data as SupportTicket[]) ?? [])
    if (!oRes.error) setOrders((oRes.data as Order[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading) {
      void loadAdminData()
    }
  }, [authLoading, profile?.role, user?.id])

  async function updateVerification(target: Profile, status: VerificationStatus) {
    setError(null)
    setNotice(null)
    const supabase = getSupabaseClient()
    const { error: err } = await supabase
      .from('profiles')
      .update({
        verification_status: status,
        verification_notes:
          status === 'verified'
            ? 'Identity and regional trade record verified by AgriConnect Admin.'
            : 'Verification rejected. Review profile details and contact support.',
      })
      .eq('id', target.id)

    if (err) {
      setError(err.message)
      return
    }
    setNotice(`${target.full_name} marked ${status}.`)
    await loadAdminData()
  }

  async function publishMarketPrice(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    const minN = Number(minPrice)
    const modN = Number(modalPrice)
    const maxN = Number(maxPrice)
    if (!commodity.trim() || !mandi.trim() || !stateName.trim() || !minN || !modN || !maxN) {
      setError('Complete all commodity, mandi, and price fields.')
      return
    }
    const supabase = getSupabaseClient()
    const { error: err } = await supabase.from('market_prices').insert({
      commodity: commodity.trim(),
      variety: variety.trim(),
      category,
      mandi: mandi.trim(),
      state: stateName.trim(),
      min_price: minN,
      modal_price: modN,
      max_price: maxN,
      unit,
    })
    if (err) {
      setError(err.message)
      return
    }
    setCommodity('')
    setVariety('')
    setMandi('')
    setStateName('')
    setMinPrice('')
    setModalPrice('')
    setMaxPrice('')
    setNotice('Mandi benchmark published.')
    await loadAdminData()
  }

  async function deleteMarketPrice(id: string) {
    const supabase = getSupabaseClient()
    await supabase.from('market_prices').delete().eq('id', id)
    setPrices((prev) => prev.filter((row) => row.id !== id))
  }

  async function archiveListing(id: string) {
    const supabase = getSupabaseClient()
    const { error: err } = await supabase
      .from('listings')
      .update({ status: 'archived' })
      .eq('id', id)
    if (err) setError(err.message)
    else await loadAdminData()
  }

  async function updateTicket(ticket: SupportTicket, nextStatus: 'in_review' | 'resolved') {
    const supabase = getSupabaseClient()
    const reply = (replyDrafts[ticket.id] ?? ticket.admin_reply).trim()
    const { error: err } = await supabase
      .from('support_tickets')
      .update({ status: nextStatus, admin_reply: reply })
      .eq('id', ticket.id)
    if (err) {
      setError(err.message)
      return
    }
    setNotice(`Support ticket "${ticket.subject}" updated.`)
    await loadAdminData()
  }

  if (authLoading) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <SkeletonRows rows={4} />
      </section>
    )
  }

  if (!user || profile?.role !== 'admin') {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <EmptyState
          title="Administrator role required"
          description="Only profiles with role = 'admin' in Supabase Postgres can verify suppliers, publish official mandi prices, moderate listings, and resolve support tickets. Standard signups cannot self-assign admin access due to Row Level Security."
          actionLabel="Return to Marketplace"
          actionTo="/marketplace"
        />
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="border-b border-[#BFA98D] pb-6">
        <SectionEyebrow index="ADM" label="Platform governance" />
        <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
          Admin control desk
        </h1>

        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
          {(
            [
              ['verification', `Profiles (${profiles.length})`],
              ['prices', `Market prices (${prices.length})`],
              ['listings', `Listings (${listings.length})`],
              ['support', `Support (${tickets.length})`],
              ['orders', `Orders (${orders.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`rounded-[2px] border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
                tab === key
                  ? 'border-[#2E3A2F] bg-[#2E3A2F] text-[#F8F6EE]'
                  : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F] hover:bg-[#D9C9B2]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} onRetry={loadAdminData} />
        </div>
      )}
      {notice && (
        <div className="mt-6">
          <SuccessBanner message={notice} />
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <SkeletonRows rows={5} />
        ) : tab === 'verification' ? (
          <div className="divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
            {profiles.map((p) => (
              <div key={p.id} className="grid grid-cols-4 items-center gap-4 py-4 lg:grid-cols-12">
                <div className="col-span-4 lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F]">
                      {p.role}
                    </span>
                    <StatusTag status={p.verification_status} />
                  </div>
                  <p className="mt-1 font-display text-xl text-[#2E3A2F]">
                    {p.full_name} {p.business_name ? `(${p.business_name})` : ''}
                  </p>
                  <p className="text-xs text-[#2E3A2F]">
                    {p.email} · {p.phone} · {p.district}, {p.state}
                  </p>
                </div>
                <div className="col-span-4 flex flex-wrap justify-end gap-2 lg:col-span-7">
                  <button
                    type="button"
                    onClick={() => updateVerification(p, 'verified')}
                    className="btn-forest min-h-[36px] px-3 py-1.5 text-xs"
                  >
                    <Check className="size-3.5" aria-hidden="true" />
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVerification(p, 'rejected')}
                    className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                  >
                    <X className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'prices' ? (
          <div className="grid grid-cols-4 gap-8 lg:grid-cols-12">
            <form
              onSubmit={publishMarketPrice}
              className="col-span-4 space-y-4 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-5 lg:col-span-5"
            >
              <h2 className="flex items-center gap-2 font-display text-2xl text-[#2E3A2F]">
                <Plus className="size-5 text-[#C96F4F]" aria-hidden="true" />
                Add mandi benchmark
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Commodity *">
                  <input
                    type="text"
                    required
                    value={commodity}
                    onChange={(e) => setCommodity(e.target.value)}
                    placeholder="e.g. Sharbati Wheat"
                    className="input-field"
                  />
                </Field>
                <Field label="Variety">
                  <input
                    type="text"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    placeholder="FAQ / Grade A"
                    className="input-field"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category">
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
                    <option>Vegetables</option>
                    <option>Fruits</option>
                    <option>Grains</option>
                    <option>Pulses</option>
                    <option>Spices</option>
                    <option>Dairy</option>
                    <option>Oilseeds</option>
                  </select>
                </Field>
                <Field label="Unit">
                  <select value={unit} onChange={(e) => setUnit(e.target.value)} className="input-field">
                    <option value="quintal">quintal</option>
                    <option value="kg">kg</option>
                    <option value="tonne">tonne</option>
                    <option value="dozen">dozen</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Mandi *">
                  <input
                    type="text"
                    required
                    value={mandi}
                    onChange={(e) => setMandi(e.target.value)}
                    placeholder="e.g. Lasalgaon"
                    className="input-field"
                  />
                </Field>
                <Field label="State *">
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="input-field"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Min (INR) *">
                  <input
                    type="number"
                    required
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </Field>
                <Field label="Modal *">
                  <input
                    type="number"
                    required
                    value={modalPrice}
                    onChange={(e) => setModalPrice(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </Field>
                <Field label="Max *">
                  <input
                    type="number"
                    required
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </Field>
              </div>
              <button type="submit" className="btn-accent w-full">
                Publish benchmark
              </button>
            </form>

            <div className="col-span-4 lg:col-span-7">
              {prices.length > 0 ? (
                <div className="divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
                  {prices.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="font-semibold text-[#2E3A2F]">
                          {row.commodity} · {row.mandi}, {row.state}
                        </p>
                        <p className="text-xs text-[#2E3A2F] tabular-nums">
                          Min {formatINR(row.min_price)} · Modal {formatINR(row.modal_price)} · Max {formatINR(row.max_price)} / {row.unit}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteMarketPrice(row.id)}
                        aria-label={`Delete ${row.commodity}`}
                        className="btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
                      >
                        <Trash2 className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No market prices published"
                  description="Add official mandi benchmark rates using the form."
                />
              )}
            </div>
          </div>
        ) : tab === 'listings' ? (
          <div className="divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
            {listings.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <StatusTag status={item.status} />
                  <p className="mt-1 font-display text-xl text-[#2E3A2F]">
                    {item.title} — {formatINR(item.price_per_unit)} / {item.unit}
                  </p>
                  <p className="text-xs text-[#2E3A2F]">
                    {item.supplier_name} · {item.district}, {item.state}
                  </p>
                </div>
                {item.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={() => archiveListing(item.id)}
                    className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                  >
                    Archive lot
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : tab === 'support' ? (
          <div className="divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
            {tickets.map((t) => (
              <div key={t.id} className="space-y-3 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F]">
                    {t.category} · {formatShortDate(t.created_at)}
                  </span>
                  <StatusTag status={t.status} />
                </div>
                <h3 className="font-display text-xl text-[#2E3A2F]">{t.subject}</h3>
                <p className="text-sm text-[#2E3A2F]">{t.message}</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={replyDrafts[t.id] ?? t.admin_reply}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    placeholder="Write administrator response..."
                    className="input-field flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => updateTicket(t, 'in_review')}
                    className="btn-secondary"
                  >
                    Mark in review
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTicket(t, 'resolved')}
                    className="btn-forest"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
            {orders.map((ord) => (
              <div key={ord.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-xs font-semibold text-[#2E3A2F] tabular-nums">
                    {ord.order_number} · {formatShortDate(ord.created_at)}
                  </p>
                  <p className="font-display text-xl text-[#2E3A2F]">
                    {ord.listing_title} ({ord.quantity} {ord.unit})
                  </p>
                  <p className="text-xs text-[#2E3A2F]">
                    {ord.delivery_district}, {ord.delivery_state} · {formatINR(ord.total_amount)}
                  </p>
                </div>
                <StatusTag status={ord.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
