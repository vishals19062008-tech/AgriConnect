import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowRight, Pause, Play, Plus, Trash2, Truck, Upload } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Link } from '../lib/router'
import {
  PRODUCE_IMAGES_BUCKET,
  formatINR,
  formatShortDate,
  getSupabaseClient,
  isSupabaseConfigured,
} from '../lib/supabase'
import type {
  Listing,
  Order,
  ProduceCategory,
  ProduceGrade,
  ProduceUnit,
} from '../types/agriconnect'
import { ListingMedia } from '../components/ui/ListingMedia'
import {
  EmptyState,
  ErrorBanner,
  Field,
  SectionEyebrow,
  SkeletonRows,
  StatusTag,
  SuccessBanner,
} from '../components/ui/Primitives'

const CATEGORIES: ProduceCategory[] = [
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Spices',
  'Dairy',
  'Oilseeds',
]
const GRADES: ProduceGrade[] = ['Grade A', 'Grade B', 'Export', 'Organic', 'Standard']
const UNITS: ProduceUnit[] = ['kg', 'quintal', 'tonne', 'dozen', 'crate', 'litre']

export function FarmerDashboardPage() {
  const { user, profile, loading: authLoading } = useAuth()

  const [listings, setListings] = useState<Listing[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [variety, setVariety] = useState('')
  const [category, setCategory] = useState<ProduceCategory>('Vegetables')
  const [grade, setGrade] = useState<ProduceGrade>('Grade A')
  const [pricePerUnit, setPricePerUnit] = useState('')
  const [unit, setUnit] = useState<ProduceUnit>('kg')
  const [availableQty, setAvailableQty] = useState('')
  const [minOrderQty, setMinOrderQty] = useState('50')
  const [harvestDate, setHarvestDate] = useState('')
  const [district, setDistrict] = useState('')
  const [stateName, setStateName] = useState('')
  const [description, setDescription] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (profile) {
      setDistrict((prev) => prev || profile.district)
      setStateName((prev) => prev || profile.state)
    }
  }, [profile])

  async function loadFarmerData() {
    if (!user || !isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const [listingsRes, ordersRes] = await Promise.all([
      supabase
        .from('listings')
        .select('*')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('*')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false }),
    ])

    if (listingsRes.error) setError(listingsRes.error.message)
    else setListings((listingsRes.data as Listing[]) ?? [])

    if (!ordersRes.error) setOrders((ordersRes.data as Order[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading) {
      void loadFarmerData()
    }
  }, [authLoading, user?.id])

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    if (!file) {
      setImageFile(null)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.')
      return
    }
    setError(null)
    setImageFile(file)
  }

  async function handleCreateListing(event: FormEvent) {
    event.preventDefault()
    if (!user) return
    setError(null)
    setNotice(null)

    const priceNum = Number(pricePerUnit)
    const availNum = Number(availableQty)
    const minNum = Number(minOrderQty)

    if (!title.trim() || !district.trim() || !stateName.trim()) {
      setError('Enter crop title, pickup district, and state.')
      return
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Asking price must be greater than zero.')
      return
    }
    if (!Number.isFinite(availNum) || availNum <= 0) {
      setError('Available quantity must be greater than zero.')
      return
    }
    if (!Number.isFinite(minNum) || minNum <= 0 || minNum > availNum) {
      setError('Minimum order quantity must be positive and not exceed available quantity.')
      return
    }

    setSubmitting(true)
    const supabase = getSupabaseClient()
    let uploadedPath: string | null = null

    if (imageFile) {
      const ext = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg'
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const objectPath = `${user.id}/${safeName}`
      const { error: uploadError } = await supabase.storage
        .from(PRODUCE_IMAGES_BUCKET)
        .upload(objectPath, imageFile, { upsert: true })

      if (uploadError) {
        setSubmitting(false)
        setError(`Photo upload failed: ${uploadError.message}`)
        return
      }
      uploadedPath = objectPath
    }

    const { error: insertError } = await supabase.from('listings').insert({
      farmer_id: user.id,
      title: title.trim(),
      variety: variety.trim(),
      category,
      grade,
      price_per_unit: priceNum,
      unit,
      available_quantity: availNum,
      min_order_quantity: minNum,
      harvest_date: harvestDate || null,
      district: district.trim(),
      state: stateName.trim(),
      description: description.trim(),
      image_path: uploadedPath,
      status: 'active',
    })

    setSubmitting(false)
    if (insertError) {
      setError(insertError.message)
      return
    }

    setTitle('')
    setVariety('')
    setPricePerUnit('')
    setAvailableQty('')
    setHarvestDate('')
    setDescription('')
    setImageFile(null)
    setNotice('Harvest lot published to the marketplace.')
    await loadFarmerData()
  }

  async function toggleListingStatus(item: Listing) {
    const supabase = getSupabaseClient()
    const nextStatus = item.status === 'active' ? 'paused' : 'active'
    const { error: updateErr } = await supabase
      .from('listings')
      .update({ status: nextStatus })
      .eq('id', item.id)

    if (updateErr) {
      setError(updateErr.message)
      return
    }
    setListings((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row)),
    )
  }

  async function deleteListing(item: Listing) {
    const supabase = getSupabaseClient()
    const { error: delErr } = await supabase.from('listings').delete().eq('id', item.id)
    if (delErr) {
      setError(delErr.message)
      return
    }
    setListings((prev) => prev.filter((row) => row.id !== item.id))
    setNotice(`Removed listing "${item.title}".`)
  }

  async function updateOrderStatus(order: Order, nextStatus: 'confirmed' | 'ready_for_pickup' | 'cancelled') {
    setError(null)
    const supabase = getSupabaseClient()
    const { error: updateErr } = await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', order.id)

    if (updateErr) {
      setError(updateErr.message)
      return
    }
    setNotice(`Order ${order.order_number} marked ${nextStatus.replace(/_/g, ' ')}.`)
    await loadFarmerData()
  }

  async function requestTransport(order: Order) {
    if (!user) return
    setError(null)
    const supabase = getSupabaseClient()
    const pickupLoc = profile
      ? `${profile.district || 'Farm origin'}, ${profile.state || ''}`.replace(/,\s*$/, '')
      : 'Farm origin'
    const { error: jobErr } = await supabase.from('transport_jobs').insert({
      order_id: order.id,
      farmer_id: user.id,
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
    setNotice(`Dispatch job posted to Transport Board for order ${order.order_number}.`)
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
          title="Farmer account required"
          description="Sign in with a farmer account or register to publish harvest lots, upload produce photos, and confirm buyer orders."
          actionLabel="Register as Farmer"
          actionTo="/register?role=farmer"
        />
      </section>
    )
  }

  if (profile && profile.role !== 'farmer' && profile.role !== 'admin') {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <EmptyState
          title={`Signed in as ${profile.role}`}
          description="Only farmer accounts can publish harvest lots. Visit your active workspace or open the marketplace."
          actionLabel="Go to Marketplace"
          actionTo="/marketplace"
        />
      </section>
    )
  }

  const activeCount = listings.filter((l) => l.status === 'active').length
  const pendingOrders = orders.filter((o) => o.status === 'pending').length

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#BFA98D] pb-8 lg:flex-row lg:items-end">
        <div>
          <SectionEyebrow index="FRM" label="Farmer workspace" />
          <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
            {profile?.business_name || profile?.full_name || 'Grower Desk'}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#2E3A2F]">
            <StatusTag status={profile?.verification_status ?? 'pending'} />
            <span>
              {profile?.district}, {profile?.state}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-3 divide-x divide-[#BFA98D] rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]">
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Active lots</dt>
            <dd className="mt-1 font-display text-2xl text-[#2E3A2F] tabular-nums">{activeCount}</dd>
          </div>
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Total orders</dt>
            <dd className="mt-1 font-display text-2xl text-[#2E3A2F] tabular-nums">{orders.length}</dd>
          </div>
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Pending</dt>
            <dd className="mt-1 font-display text-2xl text-[#C96F4F] tabular-nums">{pendingOrders}</dd>
          </div>
        </dl>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} />
        </div>
      )}
      {notice && (
        <div className="mt-6">
          <SuccessBanner message={notice} />
        </div>
      )}

      <div className="mt-8 grid grid-cols-4 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Publish New Listing Form */}
        <div className="col-span-4 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#BFA98D] pb-4">
            <Plus className="size-5 text-[#C96F4F]" aria-hidden="true" />
            <h2 className="font-display text-2xl text-[#2E3A2F]">Publish harvest lot</h2>
          </div>

          <form onSubmit={handleCreateListing} className="mt-5 space-y-4" noValidate>
            <Field label="Produce title *">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sharbati Wheat / Nashik Red Onion"
                className="input-field"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Category *">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProduceCategory)}
                  className="input-field"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Quality grade *">
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as ProduceGrade)}
                  className="input-field"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Variety / cultivar">
              <input
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="e.g. Sun-dried, single-origin"
                className="input-field"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Asking price (INR) *">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={pricePerUnit}
                  onChange={(e) => setPricePerUnit(e.target.value)}
                  placeholder="28"
                  className="input-field tabular-nums"
                />
              </Field>
              <Field label="Unit *">
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProduceUnit)}
                  className="input-field"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Available stock *">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={availableQty}
                  onChange={(e) => setAvailableQty(e.target.value)}
                  placeholder="500"
                  className="input-field tabular-nums"
                />
              </Field>
              <Field label="Minimum order *">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={minOrderQty}
                  onChange={(e) => setMinOrderQty(e.target.value)}
                  placeholder="50"
                  className="input-field tabular-nums"
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Pickup district *">
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="input-field"
                />
              </Field>
              <Field label="State *">
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="input-field"
                />
              </Field>
            </div>

            <Field label="Harvest date">
              <input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="input-field"
              />
            </Field>

            <Field label="Upload real harvest photo (Supabase Storage)" hint="JPG, PNG, or WebP up to 5 MB">
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-[2px] border border-[#BFA98D] bg-[#F8F6EE] px-3 py-2 text-sm text-[#2E3A2F]">
                <span className="flex items-center gap-2 truncate">
                  <Upload className="size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                  {imageFile ? imageFile.name : 'Choose photo file (optional)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </Field>

            <Field label="Inspection & storage notes">
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Moisture percentage, sorting method, packaging..."
                className="input-field resize-y"
              />
            </Field>

            <button type="submit" disabled={submitting} className="btn-accent w-full">
              {submitting ? 'Publishing...' : 'Publish listing'}
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Right: My Listings & Incoming Orders */}
        <div className="col-span-4 space-y-10 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between border-b border-[#BFA98D] pb-3">
              <h2 className="font-display text-2xl text-[#2E3A2F]">Your published lots</h2>
              <span className="text-xs font-medium text-[#2E3A2F] tabular-nums">
                {listings.length} total
              </span>
            </div>

            <div className="mt-4">
              {loading ? (
                <SkeletonRows rows={3} />
              ) : listings.length > 0 ? (
                <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                  {listings.map((item) => (
                    <div key={item.id} className="grid grid-cols-12 items-center gap-4 py-4">
                      <div className="col-span-4 sm:col-span-3">
                        <ListingMedia
                          imagePath={item.image_path}
                          alt={item.title}
                          aspectClass="aspect-[4/3]"
                        />
                      </div>
                      <div className="col-span-8 sm:col-span-5">
                        <StatusTag status={item.status} />
                        <h3 className="mt-2 font-display text-xl text-[#2E3A2F]">
                          <Link to={`/product/${item.id}`} className="hover:underline">
                            {item.title}
                          </Link>
                        </h3>
                        <p className="mt-1 text-xs text-[#2E3A2F] tabular-nums">
                          {formatINR(item.price_per_unit)} / {item.unit} · {item.available_quantity} {item.unit} left
                        </p>
                      </div>
                      <div className="col-span-12 flex flex-wrap justify-end gap-2 sm:col-span-4">
                        <button
                          type="button"
                          onClick={() => toggleListingStatus(item)}
                          className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                        >
                          {item.status === 'active' ? (
                            <>
                              <Pause className="size-3.5" aria-hidden="true" /> Pause
                            </>
                          ) : (
                            <>
                              <Play className="size-3.5" aria-hidden="true" /> Activate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteListing(item)}
                          aria-label={`Delete ${item.title}`}
                          className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                        >
                          <Trash2 className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No lots published yet"
                  description="Use the form on this page to create your first harvest listing."
                />
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between border-b border-[#BFA98D] pb-3">
              <h2 className="font-display text-2xl text-[#2E3A2F]">Incoming buyer orders</h2>
              <Link to="/orders" className="text-xs font-semibold underline decoration-[#C96F4F] underline-offset-4">
                Full orders ledger →
              </Link>
            </div>

            <div className="mt-4">
              {loading ? (
                <SkeletonRows rows={3} />
              ) : orders.length > 0 ? (
                <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                  {orders.slice(0, 6).map((order) => (
                    <div key={order.id} className="space-y-3 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F] tabular-nums">
                            {order.order_number} · {formatShortDate(order.created_at)}
                          </span>
                          <h3 className="font-display text-xl text-[#2E3A2F]">
                            {order.listing_title} — {order.quantity} {order.unit}
                          </h3>
                          <p className="text-xs text-[#2E3A2F]">
                            Destination: {order.delivery_district}, {order.delivery_state} · Total{' '}
                            <strong className="tabular-nums">{formatINR(order.total_amount)}</strong>
                          </p>
                        </div>
                        <StatusTag status={order.status} />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {order.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order, 'confirmed')}
                              className="btn-forest min-h-[36px] px-3 py-1.5 text-xs"
                            >
                              Confirm order
                            </button>
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order, 'cancelled')}
                              className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {order.status === 'confirmed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order, 'ready_for_pickup')}
                              className="btn-forest min-h-[36px] px-3 py-1.5 text-xs"
                            >
                              Mark ready for pickup
                            </button>
                            <button
                              type="button"
                              onClick={() => requestTransport(order)}
                              className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                            >
                              <Truck className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                              Post transport job
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No incoming orders yet"
                  description="When buyers submit orders against your active lots, they appear here for confirmation and dispatch."
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
