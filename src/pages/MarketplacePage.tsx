import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bookmark, Check, MapPin, Search, SlidersHorizontal, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Link, useRouter } from '../lib/router'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type { Listing, ProduceCategory } from '../types/agriconnect'
import { ListingMedia } from '../components/ui/ListingMedia'
import { EmptyState, ErrorBanner, SectionEyebrow, SkeletonRows, StatusTag } from '../components/ui/Primitives'

const CATEGORIES: ('All' | ProduceCategory)[] = [
  'All',
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Spices',
  'Dairy',
  'Oilseeds',
]

export function MarketplacePage() {
  const { search } = useRouter()
  const { user } = useAuth()
  const initialQuery = new URLSearchParams(search).get('q') ?? ''

  const [listings, setListings] = useState<Listing[]>([])
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState<'All' | ProduceCategory>('All')
  const [stateFilter, setStateFilter] = useState('All')
  const [gradeFilter, setGradeFilter] = useState('All')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest')

  async function fetchMarketplace() {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const { data, error: fetchError } = await supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
      setLoading(false)
      return
    }
    setListings((data as Listing[]) ?? [])

    if (user) {
      const { data: savedRows } = await supabase
        .from('saved_listings')
        .select('listing_id')
        .eq('user_id', user.id)
      if (savedRows) {
        setSavedIds(new Set(savedRows.map((row: { listing_id: string }) => row.listing_id)))
      }
    } else {
      setSavedIds(new Set())
    }
    setLoading(false)
  }

  useEffect(() => {
    void fetchMarketplace()
  }, [user?.id])

  const availableStates = useMemo(() => {
    const unique = new Set(listings.map((item) => item.state).filter(Boolean))
    return ['All', ...Array.from(unique).sort()]
  }, [listings])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const next = listings.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (stateFilter !== 'All' && item.state !== stateFilter) return false
      if (gradeFilter !== 'All' && item.grade !== gradeFilter) return false
      if (verifiedOnly && !item.supplier_verified) return false
      if (q) {
        const haystack =
          `${item.title} ${item.variety} ${item.district} ${item.state} ${item.supplier_name} ${item.category}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'price_asc') {
      next.sort((a, b) => a.price_per_unit - b.price_per_unit)
    } else if (sortBy === 'price_desc') {
      next.sort((a, b) => b.price_per_unit - a.price_per_unit)
    }
    return next
  }, [category, gradeFilter, listings, query, sortBy, stateFilter, verifiedOnly])

  async function toggleSave(listingId: string) {
    if (!user) return
    const supabase = getSupabaseClient()
    const isSaved = savedIds.has(listingId)

    setSavedIds((prev) => {
      const next = new Set(prev)
      if (isSaved) next.delete(listingId)
      else next.add(listingId)
      return next
    })

    if (isSaved) {
      await supabase
        .from('saved_listings')
        .delete()
        .eq('user_id', user.id)
        .eq('listing_id', listingId)
    } else {
      await supabase
        .from('saved_listings')
        .insert({ user_id: user.id, listing_id: listingId })
    }
  }

  function clearFilters() {
    setQuery('')
    setCategory('All')
    setStateFilter('All')
    setGradeFilter('All')
    setVerifiedOnly(false)
    setSortBy('newest')
  }

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#BFA98D] pb-8 lg:flex-row lg:items-end">
        <div>
          <SectionEyebrow index="MKT" label="Wholesale catalog" />
          <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
            Produce marketplace
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#2E3A2F]">
            Live harvest lots published by farmers on AgriConnect. Filter by crop
            category, origin state, quality grade, or supplier verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/farmer" className="btn-secondary">
            Publish a lot
          </Link>
          <Link to="/orders" className="btn-forest">
            My orders
          </Link>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-4 sm:p-5">
        <div className="grid grid-cols-4 gap-3 lg:grid-cols-12">
          <label className="relative col-span-4 lg:col-span-4">
            <span className="sr-only">Search crops, varieties, or districts</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6B7F5B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search crop, variety, district..."
              className="input-field pl-9"
            />
          </label>

          <label className="col-span-2 lg:col-span-2">
            <span className="sr-only">Filter by state</span>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="input-field"
              aria-label="Origin state"
            >
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All states' : st}
                </option>
              ))}
            </select>
          </label>

          <label className="col-span-2 lg:col-span-2">
            <span className="sr-only">Filter by grade</span>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="input-field"
              aria-label="Quality grade"
            >
              {['All', 'Grade A', 'Grade B', 'Export', 'Organic', 'Standard'].map((g) => (
                <option key={g} value={g}>
                  {g === 'All' ? 'All grades' : g}
                </option>
              ))}
            </select>
          </label>

          <label className="col-span-2 lg:col-span-2">
            <span className="sr-only">Sort listings</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="input-field"
              aria-label="Sort order"
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </label>

          <div className="col-span-2 flex items-center lg:col-span-2">
            <button
              type="button"
              onClick={() => setVerifiedOnly((v) => !v)}
              aria-pressed={verifiedOnly}
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border px-3 text-sm font-medium transition-colors duration-150 ${
                verifiedOnly
                  ? 'border-[#C96F4F] bg-[#2E3A2F] text-[#F8F6EE]'
                  : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F]'
              }`}
            >
              {verifiedOnly ? (
                <Check className="size-4 text-[#C96F4F]" aria-hidden="true" />
              ) : (
                <SlidersHorizontal className="size-4 text-[#6B7F5B]" aria-hidden="true" />
              )}
              Verified only
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#BFA98D] pt-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Produce category">
            {CATEGORIES.map((cat) => {
              const active = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`rounded-[2px] border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] transition-colors duration-150 ${
                    active
                      ? 'border-[#2E3A2F] bg-[#2E3A2F] text-[#F8F6EE]'
                      : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F] hover:bg-[#D9C9B2]'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-[#2E3A2F]">
            <span className="tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'lot' : 'lots'} shown
            </span>
            {(query || category !== 'All' || stateFilter !== 'All' || gradeFilter !== 'All' || verifiedOnly) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 underline decoration-[#C96F4F] underline-offset-4"
              >
                <X className="size-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {error && <ErrorBanner message={error} onRetry={fetchMarketplace} />}

        {loading ? (
          <SkeletonRows rows={5} />
        ) : filtered.length > 0 ? (
          <div className="divide-y divide-[#BFA98D] border-y border-[#BFA98D]">
            {filtered.map((item) => {
              const isSaved = savedIds.has(item.id)
              return (
                <article
                  key={item.id}
                  className="grid grid-cols-4 items-center gap-6 py-6 lg:grid-cols-12"
                >
                  <div className="col-span-4 lg:col-span-3">
                    <Link to={`/product/${item.id}`} className="block">
                      <ListingMedia
                        imagePath={item.image_path}
                        alt={`${item.title} harvested in ${item.district}`}
                        aspectClass="aspect-[16/10]"
                      />
                    </Link>
                  </div>

                  <div className="col-span-4 lg:col-span-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#2E3A2F]">
                        {item.category} · {item.grade}
                      </span>
                      {item.supplier_verified && <StatusTag status="verified" />}
                    </div>

                    <h2 className="mt-2 font-display text-2xl text-[#2E3A2F]">
                      <Link to={`/product/${item.id}`} className="hover:underline">
                        {item.title}
                      </Link>
                    </h2>

                    <p className="mt-1 text-sm text-[#2E3A2F]">
                      {item.variety ? `${item.variety} · ` : ''}
                      Supplier: <span className="font-medium">{item.supplier_name || 'Grower'}</span>
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#2E3A2F]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />
                        {item.district}, {item.state}
                      </span>
                      {item.harvest_date && (
                        <span>Harvested: {formatShortDate(item.harvest_date)}</span>
                      )}
                    </div>
                  </div>

                  <div className="col-span-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#BFA98D] pt-4 lg:col-span-4 lg:flex-nowrap lg:justify-end lg:border-t-0 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="font-display text-2xl text-[#2E3A2F] tabular-nums">
                        {formatINR(item.price_per_unit)}
                        <span className="font-sans text-sm font-normal"> / {item.unit}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#2E3A2F] tabular-nums">
                        {item.available_quantity} {item.unit} avail · min {item.min_order_quantity}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {user && (
                        <button
                          type="button"
                          onClick={() => toggleSave(item.id)}
                          aria-pressed={isSaved}
                          aria-label={isSaved ? `Remove ${item.title} from watchlist` : `Save ${item.title} to watchlist`}
                          className={`flex size-11 items-center justify-center rounded-[2px] border transition-colors duration-150 ${
                            isSaved
                              ? 'border-[#C96F4F] bg-[#D9C9B2] text-[#2E3A2F]'
                              : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F] hover:border-[#2E3A2F]'
                          }`}
                        >
                          <Bookmark
                            className={`size-4 ${isSaved ? 'fill-[#C96F4F] text-[#C96F4F]' : 'text-[#6B7F5B]'}`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                      <Link to={`/product/${item.id}`} className="btn-secondary">
                        View lot
                        <ArrowRight className="size-4 text-[#C96F4F]" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <EmptyState
            title="No produce lots match these criteria"
            description="Adjust your search or filters, or publish a new harvest listing from the Farmer Dashboard."
            actionLabel={listings.length > 0 ? 'Clear all filters' : 'Publish a produce lot'}
            onAction={listings.length > 0 ? clearFilters : undefined}
            actionTo={listings.length === 0 ? '/farmer' : undefined}
          />
        )}
      </div>
    </section>
  )
}
