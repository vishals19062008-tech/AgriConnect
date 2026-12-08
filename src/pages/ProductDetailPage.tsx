import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, Calendar, MapPin, ShieldCheck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Link, useRouter } from '../lib/router'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type { Listing } from '../types/agriconnect'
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

export function ProductDetailPage({ listingId }: { listingId: string }) {
  const { user, profile } = useAuth()
  const { navigate } = useRouter()

  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSaved, setIsSaved] = useState(false)

  const [quantity, setQuantity] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryDistrict, setDeliveryDistrict] = useState(profile?.district ?? '')
  const [deliveryState, setDeliveryState] = useState(profile?.state ?? '')
  const [buyerNotes, setBuyerNotes] = useState('')
  const [orderError, setOrderError] = useState<string | null>(null)
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null)
  const [placingOrder, setPlacingOrder] = useState(false)

  useEffect(() => {
    if (profile) {
      setDeliveryDistrict((prev) => prev || profile.district)
      setDeliveryState((prev) => prev || profile.state)
    }
  }, [profile])

  useEffect(() => {
    let active = true
    async function loadListing() {
      if (!isSupabaseConfigured) {
        setLoading(false)
        return
      }
      setLoading(true)
      const supabase = getSupabaseClient()
      const { data, error: fetchError } = await supabase
        .from('listings')
        .select('*')
        .eq('id', listingId)
        .maybeSingle()

      if (!active) return
      if (fetchError) {
        setError(fetchError.message)
        setLoading(false)
        return
      }

      const item = data as Listing | null
      setListing(item)
      if (item) {
        setQuantity(String(item.min_order_quantity))
      }

      if (user && item) {
        const { data: savedRow } = await supabase
          .from('saved_listings')
          .select('id')
          .eq('user_id', user.id)
          .eq('listing_id', item.id)
          .maybeSingle()
        if (active) setIsSaved(Boolean(savedRow))
      }
      if (active) setLoading(false)
    }

    void loadListing()
    return () => {
      active = false
    }
  }, [listingId, user?.id])

  async function toggleSaved() {
    if (!user || !listing) return
    const supabase = getSupabaseClient()
    if (isSaved) {
      setIsSaved(false)
      await supabase
        .from('saved_listings')
        .delete()
        .eq('user_id', user.id)
        .eq('listing_id', listing.id)
    } else {
      setIsSaved(true)
      await supabase
        .from('saved_listings')
        .insert({ user_id: user.id, listing_id: listing.id })
    }
  }

  async function handleOrderSubmit(event: FormEvent) {
    event.preventDefault()
    if (!listing || !user) return
    setOrderError(null)
    setOrderSuccess(null)

    const numericQty = Number(quantity)
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      setOrderError('Enter a valid order quantity.')
      return
    }
    if (numericQty < listing.min_order_quantity) {
      setOrderError(`Minimum order is ${listing.min_order_quantity} ${listing.unit}.`)
      return
    }
    if (numericQty > listing.available_quantity) {
      setOrderError(`Only ${listing.available_quantity} ${listing.unit} available.`)
      return
    }
    if (!deliveryAddress.trim() || !deliveryDistrict.trim() || !deliveryState.trim()) {
      setOrderError('Enter complete delivery address, district, and state.')
      return
    }

    setPlacingOrder(true)
    const supabase = getSupabaseClient()
    const { data, error: insertError } = await supabase
      .from('orders')
      .insert({
        listing_id: listing.id,
        buyer_id: user.id,
        farmer_id: listing.farmer_id,
        listing_title: listing.title,
        unit: listing.unit,
        quantity: numericQty,
        unit_price: listing.price_per_unit,
        order_number: 'PENDING',
        delivery_address: deliveryAddress.trim(),
        delivery_district: deliveryDistrict.trim(),
        delivery_state: deliveryState.trim(),
        buyer_notes: buyerNotes.trim(),
      })
      .select('order_number')
      .single()

    setPlacingOrder(false)
    if (insertError) {
      setOrderError(insertError.message)
      return
    }

    const orderNumber = (data as { order_number: string } | null)?.order_number ?? ''
    setOrderSuccess(`Order ${orderNumber} placed. The farmer has been notified.`)
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <SkeletonRows rows={5} />
      </section>
    )
  }

  if (error || !listing) {
    return (
      <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        {error && <ErrorBanner message={error} />}
        <div className="mt-6">
          <EmptyState
            title="Produce lot not found"
            description="This listing may have been archived, sold out, or removed."
            actionLabel="Back to marketplace"
            actionTo="/marketplace"
          />
        </div>
      </section>
    )
  }

  const numericQty = Number(quantity) || 0
  const estimatedTotal = numericQty * listing.price_per_unit
  const isOwner = user?.id === listing.farmer_id

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BFA98D] pb-5">
        <Link to="/marketplace" className="btn-secondary">
          <ArrowLeft className="size-4 text-[#6B7F5B]" aria-hidden="true" />
          Back to marketplace
        </Link>
        {user && (
          <button
            type="button"
            onClick={toggleSaved}
            aria-pressed={isSaved}
            className="btn-secondary"
          >
            <Bookmark
              className={`size-4 ${isSaved ? 'fill-[#C96F4F] text-[#C96F4F]' : 'text-[#6B7F5B]'}`}
              aria-hidden="true"
            />
            {isSaved ? 'Saved in watchlist' : 'Save lot'}
          </button>
        )}
      </div>

      <div className="mt-8 grid grid-cols-4 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Uploaded photo + specifications */}
        <div className="col-span-4 space-y-6 lg:col-span-7">
          <ListingMedia
            imagePath={listing.image_path}
            alt={`${listing.title} from ${listing.district}`}
            aspectClass="aspect-[16/10]"
          />

          <div className="border-t border-[#BFA98D] pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <SectionEyebrow label={`${listing.category} / ${listing.grade}`} />
              <StatusTag status={listing.supplier_verified ? 'verified' : 'pending'} />
            </div>
            <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
              {listing.title}
            </h1>
            {listing.variety && (
              <p className="mt-2 text-base font-medium text-[#2E3A2F]">
                Variety: {listing.variety}
              </p>
            )}
            {listing.description && (
              <p className="mt-4 text-sm leading-7 text-[#2E3A2F]">{listing.description}</p>
            )}
          </div>

          <dl className="grid grid-cols-2 divide-y divide-[#BFA98D] border-y border-[#BFA98D] text-sm sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="py-4 sm:pr-4">
              <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Supplier</dt>
              <dd className="mt-1 font-semibold text-[#2E3A2F]">{listing.supplier_name}</dd>
            </div>
            <div className="py-4 sm:px-4">
              <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Origin</dt>
              <dd className="mt-1 flex items-center gap-1 font-semibold text-[#2E3A2F]">
                <MapPin className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                {listing.district}, {listing.state}
              </dd>
            </div>
            <div className="py-4 sm:px-4">
              <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Harvest date</dt>
              <dd className="mt-1 flex items-center gap-1 font-semibold text-[#2E3A2F]">
                <Calendar className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                {formatShortDate(listing.harvest_date)}
              </dd>
            </div>
            <div className="py-4 sm:pl-4">
              <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Verification</dt>
              <dd className="mt-1 flex items-center gap-1 font-semibold text-[#2E3A2F]">
                <ShieldCheck className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                {listing.supplier_verified ? 'Verified grower' : 'Pending review'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Order sheet */}
        <div className="col-span-4 lg:col-span-5">
          <div className="rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-6 sm:p-7">
            <div className="flex items-baseline justify-between border-b border-[#BFA98D] pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2E3A2F]">
                  Asking rate
                </p>
                <p className="mt-1 font-display text-4xl text-[#2E3A2F] tabular-nums">
                  {formatINR(listing.price_per_unit)}
                  <span className="font-sans text-base font-normal"> / {listing.unit}</span>
                </p>
              </div>
              <StatusTag status={listing.status} />
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 border-b border-[#BFA98D] pb-4 text-sm">
              <div>
                <dt className="text-xs text-[#2E3A2F]">Available stock</dt>
                <dd className="font-semibold text-[#2E3A2F] tabular-nums">
                  {listing.available_quantity} {listing.unit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#2E3A2F]">Minimum order</dt>
                <dd className="font-semibold text-[#2E3A2F] tabular-nums">
                  {listing.min_order_quantity} {listing.unit}
                </dd>
              </div>
            </dl>

            {!user ? (
              <div className="mt-6 space-y-4">
                <p className="text-sm leading-6 text-[#2E3A2F]">
                  Sign in or register as a buyer to place a locked-price order against
                  this lot.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="btn-accent w-full"
                  >
                    Sign in to order
                    <ArrowRight className="size-5" aria-hidden="true" />
                  </button>
                  <Link to="/register?role=buyer" className="btn-secondary w-full">
                    Register Buyer account
                  </Link>
                </div>
              </div>
            ) : isOwner ? (
              <div className="mt-6 space-y-3">
                <p className="text-sm leading-6 text-[#2E3A2F]">
                  This is your active farm listing. Manage stock, pricing, and incoming
                  orders from your Farmer Dashboard.
                </p>
                <Link to="/farmer" className="btn-forest w-full">
                  Manage in Farmer Dashboard
                </Link>
              </div>
            ) : listing.status !== 'active' || listing.available_quantity <= 0 ? (
              <div className="mt-6">
                <ErrorBanner message="This lot is currently unavailable for new orders." />
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="mt-6 space-y-4" noValidate>
                {orderError && <ErrorBanner message={orderError} />}
                {orderSuccess && (
                  <div className="space-y-3">
                    <SuccessBanner message={orderSuccess} />
                    <Link to="/orders" className="btn-forest w-full">
                      View order in Orders Ledger
                    </Link>
                  </div>
                )}

                <Field
                  label={`Order quantity (${listing.unit}) *`}
                  hint={`Between ${listing.min_order_quantity} and ${listing.available_quantity} ${listing.unit}`}
                >
                  <input
                    type="number"
                    step="0.01"
                    min={listing.min_order_quantity}
                    max={listing.available_quantity}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </Field>

                <Field label="Delivery address / mandi gate *">
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Warehouse, APMC stall, or street address"
                    className="input-field"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Delivery district *">
                    <input
                      type="text"
                      required
                      value={deliveryDistrict}
                      onChange={(e) => setDeliveryDistrict(e.target.value)}
                      placeholder="District"
                      className="input-field"
                    />
                  </Field>
                  <Field label="Delivery state *">
                    <input
                      type="text"
                      required
                      value={deliveryState}
                      onChange={(e) => setDeliveryState(e.target.value)}
                      placeholder="State"
                      className="input-field"
                    />
                  </Field>
                </div>

                <Field label="Packaging / timing notes">
                  <textarea
                    rows={2}
                    value={buyerNotes}
                    onChange={(e) => setBuyerNotes(e.target.value)}
                    placeholder="Crate specs, unloading hours, inspection notes"
                    className="input-field resize-y"
                  />
                </Field>

                <div className="flex items-center justify-between border-t border-[#BFA98D] pt-4 text-sm">
                  <span className="font-medium text-[#2E3A2F]">Estimated order total</span>
                  <span className="font-display text-2xl text-[#2E3A2F] tabular-nums">
                    {formatINR(Math.max(estimatedTotal, 0))}
                  </span>
                </div>

                <button type="submit" disabled={placingOrder} className="btn-accent w-full">
                  {placingOrder ? 'Submitting order...' : 'Place order'}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
