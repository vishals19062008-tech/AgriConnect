import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Search,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Truck,
} from 'lucide-react'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import { Link, useRouter } from '../lib/router'
import { Reveal } from '../lib/reveal'
import type { Listing, MarketPrice } from '../types/agriconnect'
import { ListingMedia } from '../components/ui/ListingMedia'
import { EmptyState, SectionEyebrow, SkeletonRows, StatusTag } from '../components/ui/Primitives'

export function HomePage() {
  const { navigate } = useRouter()
  const [heroQuery, setHeroQuery] = useState('')
  const [listings, setListings] = useState<Listing[]>([])
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([])
  const [stats, setStats] = useState({ listings: 0, orders: 0, verifiedSuppliers: 0 })
  const [loadingData, setLoadingData] = useState(true)

  useEffect(() => {
    let active = true
    async function loadHomeData() {
      if (!isSupabaseConfigured) {
        setLoadingData(false)
        return
      }
      const supabase = getSupabaseClient()
      const [listingsRes, pricesRes, listingCountRes] = await Promise.all([
        supabase
          .from('listings')
          .select('*')
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(4),
        supabase
          .from('market_prices')
          .select('*')
          .order('recorded_at', { ascending: false })
          .limit(6),
        supabase
          .from('listings')
          .select('id, supplier_verified', { count: 'exact' })
          .eq('status', 'active'),
      ])

      if (!active) return
      const activeListings = (listingsRes.data as Listing[] | null) ?? []
      setListings(activeListings)
      setMarketPrices((pricesRes.data as MarketPrice[] | null) ?? [])

      const allRows = (listingCountRes.data as { id: string; supplier_verified: boolean }[] | null) ?? []
      setStats({
        listings: listingCountRes.count ?? activeListings.length,
        orders: 0,
        verifiedSuppliers: allRows.filter((row) => row.supplier_verified).length,
      })
      setLoadingData(false)
    }

    void loadHomeData()
    return () => {
      active = false
    }
  }, [])

  function handleHeroSearch(event: FormEvent) {
    event.preventDefault()
    const trimmed = heroQuery.trim()
    navigate(trimmed ? `/marketplace?q=${encodeURIComponent(trimmed)}` : '/marketplace')
  }

  return (
    <div>
      {/* 1. HERO: Asymmetric 12-col editorial grid, typography + live trade ledger preview */}
      <section className="border-b border-[#BFA98D] bg-[#F8F6EE]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-4 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-20">
          <div className="col-span-4 flex flex-col justify-between lg:col-span-7">
            <div>
              <SectionEyebrow index="01" label="Direct wholesale agricultural exchange" />
              <h1 className="mt-5 font-display text-[clamp(2.5rem,4.6vw,4.5rem)] leading-[1.04] text-[#2E3A2F]">
                Direct trade from <em className="italic">harvest lot</em> to buyer dispatch.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-[#2E3A2F] sm:text-lg sm:leading-8">
                AgriConnect replaces opaque broker chains with verified grower lots,
                documented mandi benchmarks, and scheduled regional freight in one
                auditable ledger.
              </p>

              <form
                onSubmit={handleHeroSearch}
                role="search"
                className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row"
              >
                <label className="relative flex-1">
                  <span className="sr-only">Search crop, variety, or district</span>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#6B7F5B]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search crop, variety, or district (e.g. Nashik)"
                    className="input-field pl-10"
                  />
                </label>
                <button type="submit" className="btn-accent shrink-0">
                  Browse lots
                  <ArrowRight className="size-5" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/register?role=farmer" className="btn-forest">
                  <Sprout className="size-4 text-[#D9C9B2]" aria-hidden="true" />
                  Sell harvest lots
                </Link>
                <Link to="/register?role=buyer" className="btn-secondary">
                  Source produce
                  <ArrowRight className="size-4 text-[#6B7F5B]" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <dl className="mt-10 grid grid-cols-3 border-t border-[#BFA98D] pt-6">
              <div className="pr-4">
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-[#2E3A2F]">
                  Active lots
                </dt>
                <dd className="mt-1 font-display text-3xl text-[#2E3A2F] tabular-nums">
                  {loadingData ? '—' : stats.listings}
                </dd>
              </div>
              <div className="border-l border-[#BFA98D] px-4">
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-[#2E3A2F]">
                  Verified lots
                </dt>
                <dd className="mt-1 font-display text-3xl text-[#2E3A2F] tabular-nums">
                  {loadingData ? '—' : stats.verifiedSuppliers}
                </dd>
              </div>
              <div className="border-l border-[#BFA98D] pl-4">
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-[#2E3A2F]">
                  Benchmarks
                </dt>
                <dd className="mt-1 font-display text-3xl text-[#2E3A2F] tabular-nums">
                  {loadingData ? '—' : marketPrices.length}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right 5 cols: Live Trade Board UI instead of stock photography */}
          <div className="col-span-4 lg:col-span-5">
            <div className="rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]">
              <div className="flex items-center justify-between border-b border-[#BFA98D] px-5 py-3.5">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2E3A2F]">
                  Live Exchange Snapshot
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E3A2F]">
                  <span className="size-2 rounded-[1px] bg-[#6B7F5B]" aria-hidden="true" />
                  Supabase Live
                </span>
              </div>

              <div className="divide-y divide-[#BFA98D] px-5">
                {loadingData ? (
                  <div className="py-5">
                    <SkeletonRows rows={3} />
                  </div>
                ) : listings.length > 0 ? (
                  listings.slice(0, 3).map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.id}`}
                      className="grid grid-cols-12 items-center gap-3 py-4 transition-colors duration-150 hover:bg-[#F8F6EE]/60"
                    >
                      <div className="col-span-7">
                        <p className="text-sm font-semibold text-[#2E3A2F]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#2E3A2F]">
                          {item.district}, {item.state} · {item.grade}
                        </p>
                      </div>
                      <div className="col-span-5 text-right">
                        <p className="text-sm font-semibold text-[#2E3A2F] tabular-nums">
                          {formatINR(item.price_per_unit)} / {item.unit}
                        </p>
                        <p className="mt-0.5 text-xs text-[#2E3A2F] tabular-nums">
                          {item.available_quantity} {item.unit} avail.
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="py-8">
                    <p className="font-display text-xl text-[#2E3A2F]">
                      Order book ready for first harvest lots.
                    </p>
                    <p className="mt-2 text-sm leading-6 text-[#2E3A2F]">
                      No active supplier listings have been published yet. Farmers can
                      publish verified lots with uploaded harvest photos directly from
                      the Farmer Desk.
                    </p>
                    <Link to="/register?role=farmer" className="btn-secondary mt-4">
                      Publish first lot
                    </Link>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[#BFA98D] bg-[#2E3A2F] px-5 py-3 text-xs text-[#F8F6EE]">
                <span>Direct custody · No unverified synthetic data</span>
                <Link to="/marketplace" className="font-semibold text-[#D9C9B2] hover:text-[#F8F6EE]">
                  Full board →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FARMER AND BUYER ENTRY POINTS (Asymmetric split band) */}
      <section className="border-b border-[#BFA98D] bg-[#D9C9B2]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-4 lg:grid-cols-12">
          <Reveal className="col-span-4 border-b border-[#BFA98D] p-6 sm:p-8 lg:col-span-6 lg:border-b-0 lg:border-r lg:p-12">
            <SectionEyebrow index="02A" label="For Farmers & FPOs" />
            <h2 className="mt-4 font-display text-3xl text-[#2E3A2F]">
              List graded harvest inventory with real-time order control.
            </h2>
            <ul className="mt-5 space-y-2.5 border-t border-[#BFA98D] pt-5 text-sm text-[#2E3A2F]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                Upload real lot photos to Supabase Storage with minimum order quantities.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                Confirm incoming buyer orders and auto-decrement available stock.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                Dispatch pickup requests directly to registered regional transporters.
              </li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/register?role=farmer" className="btn-accent">
                Open Farmer account
                <ArrowRight className="size-5" aria-hidden="true" />
              </Link>
              <Link to="/farmer" className="btn-secondary">
                Farmer dashboard
              </Link>
            </div>
          </Reveal>

          <Reveal delayMs={60} className="col-span-4 p-6 sm:p-8 lg:col-span-6 lg:p-12">
            <SectionEyebrow index="02B" label="For Institutional Buyers" />
            <h2 className="mt-4 font-display text-3xl text-[#2E3A2F]">
              Source traceable lots by district, grade, and dispatch readiness.
            </h2>
            <ul className="mt-5 space-y-2.5 border-t border-[#BFA98D] pt-5 text-sm text-[#2E3A2F]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                Filter active supply by category, origin state, grade, and verification badge.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                Save shortlisted lots to your account watchlist and place locked-price orders.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                Receive live status alerts from order confirmation through mandi delivery.
              </li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/register?role=buyer" className="btn-forest">
                Open Buyer account
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/marketplace" className="btn-secondary">
                Inspect marketplace
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. MARKETPLACE PREVIEW */}
      <section className="border-b border-[#BFA98D] bg-[#F8F6EE]">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="flex flex-col justify-between gap-6 border-b border-[#BFA98D] pb-6 md:flex-row md:items-end">
            <div>
              <SectionEyebrow index="03" label="Marketplace preview" />
              <h2 className="mt-3 font-display text-3xl text-[#2E3A2F] sm:text-4xl">
                Current grower inventory
              </h2>
            </div>
            <Link to="/marketplace" className="btn-secondary shrink-0">
              View full catalog & filters
              <ArrowRight className="size-4 text-[#6B7F5B]" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8">
            {loadingData ? (
              <SkeletonRows rows={4} />
            ) : listings.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
                {listings.map((listing, idx) => (
                  <Reveal
                    key={listing.id}
                    delayMs={idx * 40}
                    className={`rounded-[2px] border border-[#BFA98D] bg-[#F8F6EE] p-5 ${
                      idx === 0 ? 'lg:col-span-6' : 'lg:col-span-6'
                    }`}
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <ListingMedia
                          imagePath={listing.image_path}
                          alt={`${listing.title} from ${listing.district}`}
                          aspectClass="aspect-[4/3]"
                        />
                      </div>
                      <div className="flex flex-col justify-between sm:col-span-7">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#2E3A2F]">
                              {listing.category} · {listing.grade}
                            </span>
                            {listing.supplier_verified && (
                              <StatusTag status="verified" />
                            )}
                          </div>
                          <h3 className="mt-2 font-display text-2xl text-[#2E3A2F]">
                            <Link
                              to={`/product/${listing.id}`}
                              className="hover:underline"
                            >
                              {listing.title}
                            </Link>
                          </h3>
                          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#2E3A2F]">
                            <MapPin className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                            {listing.district}, {listing.state}
                          </p>
                        </div>

                        <div className="mt-4 flex items-end justify-between border-t border-[#BFA98D] pt-3">
                          <div>
                            <p className="text-lg font-semibold text-[#2E3A2F] tabular-nums">
                              {formatINR(listing.price_per_unit)}{' '}
                              <span className="text-xs font-normal">/ {listing.unit}</span>
                            </p>
                            <p className="text-xs text-[#2E3A2F] tabular-nums">
                              {listing.available_quantity} {listing.unit} available · min {listing.min_order_quantity}
                            </p>
                          </div>
                          <Link
                            to={`/product/${listing.id}`}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#2E3A2F] underline decoration-[#C96F4F] underline-offset-4"
                          >
                            Inspect lot
                            <ArrowRight className="size-4 text-[#C96F4F]" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No active produce listings yet"
                description="Listings published by verified farmers appear here immediately. Sign in as a farmer to publish the first lot with harvest details and optional photo upload."
                actionLabel="Create farmer listing"
                actionTo="/farmer"
              />
            )}
          </div>
        </div>
      </section>

      {/* 4. MARKET PRICES TABLE */}
      <section className="border-b border-[#BFA98D] bg-[#D9C9B2]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-4 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-20">
          <div className="col-span-4 lg:col-span-4">
            <SectionEyebrow index="04" label="Market prices" />
            <h2 className="mt-3 font-display text-3xl text-[#2E3A2F]">
              Mandi benchmark sheet
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#2E3A2F]">
              Daily modal, minimum, and maximum rates published by the AgriConnect
              Market Desk so farmers and buyers negotiate from shared numbers.
            </p>
            <div className="mt-5 flex items-center gap-2 border-l-2 border-[#C96F4F] pl-3 text-xs text-[#2E3A2F]">
              <TrendingUp className="size-4 text-[#C96F4F]" aria-hidden="true" />
              <span>Managed via Admin Market Desk in Supabase Postgres</span>
            </div>
          </div>

          <div className="col-span-4 lg:col-span-8">
            {loadingData ? (
              <SkeletonRows rows={4} />
            ) : marketPrices.length > 0 ? (
              <div className="overflow-x-auto rounded-[2px] border border-[#BFA98D] bg-[#F8F6EE]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#BFA98D] bg-[#2E3A2F] text-xs uppercase tracking-[0.1em] text-[#F8F6EE]">
                      <th className="px-4 py-3 font-semibold">Commodity</th>
                      <th className="px-4 py-3 font-semibold">Mandi / State</th>
                      <th className="px-4 py-3 text-right font-semibold">Min</th>
                      <th className="px-4 py-3 text-right font-semibold">Modal</th>
                      <th className="px-4 py-3 text-right font-semibold">Max</th>
                      <th className="px-4 py-3 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#BFA98D]">
                    {marketPrices.map((row) => (
                      <tr key={row.id} className="hover:bg-[#D9C9B2]/35">
                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-[#2E3A2F]">{row.commodity}</span>
                          {row.variety && (
                            <span className="block text-xs text-[#2E3A2F]">{row.variety}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-[#2E3A2F]">
                          {row.mandi}, {row.state}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-[#2E3A2F]">
                          {formatINR(row.min_price)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#2E3A2F]">
                          {formatINR(row.modal_price)} / {row.unit}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-[#2E3A2F]">
                          {formatINR(row.max_price)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs tabular-nums text-[#2E3A2F]">
                          {formatShortDate(row.recorded_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No mandi price benchmarks published yet"
                description="We do not display fabricated market prices. Administrators can publish verified commodity quotes in the Admin Control Desk."
                actionLabel="Open Admin Market Desk"
                actionTo="/admin"
              />
            )}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (Numbered ruled ledger) */}
      <section className="border-b border-[#BFA98D] bg-[#F8F6EE]">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="max-w-2xl">
            <SectionEyebrow index="05" label="How it works" />
            <h2 className="mt-3 font-display text-3xl text-[#2E3A2F] sm:text-4xl">
              Four verifiable stages from field grade to final receipt.
            </h2>
          </div>

          <div className="mt-10 divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
            {[
              {
                num: '01',
                title: 'Grower verification & lot publication',
                actor: 'Farmer + Admin',
                detail:
                  'Growers register with district and FPO details, upload real produce photography to Supabase Storage, and set lot volume, grade, and minimum order quantity.',
              },
              {
                num: '02',
                title: 'Buyer inspection & locked-price order',
                actor: 'Wholesale Buyer',
                detail:
                  'Buyers compare asking prices against mandi benchmarks and submit quantity-validated orders. Unit price and stock limits are enforced server-side in Postgres.',
              },
              {
                num: '03',
                title: 'Stock confirmation & dispatch request',
                actor: 'Farmer',
                detail:
                  'Confirming an order deducts available lot stock atomically and lets the farmer post a pickup job to the regional transport board.',
              },
              {
                num: '04',
                title: 'Carrier assignment & live status updates',
                actor: 'Transporter',
                detail:
                  'Verified transporters claim open pickup loads, log vehicle capacity and freight quote, and broadcast real-time transit milestones to both parties.',
              },
            ].map((step, idx) => (
              <Reveal
                key={step.num}
                delayMs={idx * 40}
                className="grid grid-cols-4 items-start gap-4 py-6 lg:grid-cols-12 lg:gap-8"
              >
                <div className="col-span-1 lg:col-span-2">
                  <span className="font-display text-3xl text-[#C96F4F] tabular-nums">
                    {step.num}
                  </span>
                </div>
                <div className="col-span-3 lg:col-span-4">
                  <h3 className="font-display text-2xl text-[#2E3A2F]">{step.title}</h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-[#2E3A2F]">
                    Owner: {step.actor}
                  </p>
                </div>
                <div className="col-span-4 lg:col-span-6">
                  <p className="text-sm leading-6 text-[#2E3A2F]">{step.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TRANSPORT & LOGISTICS + 7. TRUST & VERIFICATION (Dark Primary Band + Split) */}
      <section className="bg-[#2E3A2F] text-[#F8F6EE]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-4 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-20">
          <div className="col-span-4 border-b border-[#6B7F5B]/50 pb-8 lg:col-span-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-10">
            <SectionEyebrow index="06" label="Transport & logistics" tone="dark" />
            <h2 className="mt-4 font-display text-3xl text-[#F8F6EE]">
              Freight integrated into every confirmed order.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#D9C9B2]">
              No separate spreadsheets or phone-tag dispatch. When a farmer marks an
              order ready for pickup, route origin, dropoff district, cargo tonnage,
              and carrier tracking stay linked to the order record.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#6B7F5B]/50 pt-6">
              <div>
                <Truck className="size-5 text-[#C96F4F]" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#F8F6EE]">Open load board</p>
                <p className="mt-1 text-xs leading-5 text-[#D9C9B2]">
                  Transporters view open farm-to-mandi dispatches and claim jobs with vehicle details.
                </p>
              </div>
              <div>
                <ClipboardCheck className="size-5 text-[#6B7F5B]" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#F8F6EE]">Chain-of-custody logs</p>
                <p className="mt-1 text-xs leading-5 text-[#D9C9B2]">
                  Picked-up, in-transit, and delivered updates sync to orders and Realtime alerts.
                </p>
              </div>
            </div>
            <Link
              to="/transport"
              className="mt-7 inline-flex items-center gap-2 rounded-[2px] border border-[#D9C9B2] px-4 py-2.5 text-sm font-semibold text-[#F8F6EE] transition-colors duration-150 hover:bg-[#F8F6EE] hover:text-[#2E3A2F]"
            >
              Open Transport Board
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="col-span-4 lg:col-span-6 lg:pl-2">
            <SectionEyebrow index="07" label="Trust & verification" tone="dark" />
            <h2 className="mt-4 font-display text-3xl text-[#F8F6EE]">
              Accountability enforced at database level.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#D9C9B2]">
              Every profile, produce lot, order, and support case is protected by
              PostgreSQL Row Level Security. Verification badges can only be issued by
              platform administrators.
            </p>
            <dl className="mt-6 space-y-4 border-t border-[#6B7F5B]/50 pt-6 text-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#C96F4F]" aria-hidden="true" />
                <div>
                  <dt className="font-semibold text-[#F8F6EE]">Admin-gated verification</dt>
                  <dd className="text-xs leading-5 text-[#D9C9B2]">
                    Database triggers block self-elevation of verification badges or admin roles.
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#6B7F5B]" aria-hidden="true" />
                <div>
                  <dt className="font-semibold text-[#F8F6EE]">Server-validated order totals</dt>
                  <dd className="text-xs leading-5 text-[#D9C9B2]">
                    Prices and minimum order quantities are computed from the active listing row on insert.
                  </dd>
                </div>
              </div>
            </dl>
            <Link
              to="/support"
              className="mt-7 inline-flex items-center gap-2 rounded-[2px] border border-[#6B7F5B] px-4 py-2.5 text-sm font-semibold text-[#F8F6EE] transition-colors duration-150 hover:border-[#F8F6EE]"
            >
              Dispute & Support Desk
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
