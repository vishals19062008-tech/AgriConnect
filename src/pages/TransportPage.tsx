import { useEffect, useState } from 'react'
import { MapPin, Truck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { formatINR, formatShortDate, getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import type { TransportJob, TransportStatus } from '../types/agriconnect'
import {
  EmptyState,
  ErrorBanner,
  Field,
  SectionEyebrow,
  SkeletonRows,
  StatusTag,
  SuccessBanner,
} from '../components/ui/Primitives'

export function TransportPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [jobs, setJobs] = useState<TransportJob[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [vehicleInput, setVehicleInput] = useState('')
  const [quoteInput, setQuoteInput] = useState('')
  const [noteInput, setNoteInput] = useState('')

  useEffect(() => {
    if (profile?.vehicle_type) {
      setVehicleInput((prev) => prev || profile.vehicle_type)
    }
  }, [profile])

  async function loadJobs() {
    if (!user || !isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const supabase = getSupabaseClient()
    const { data, error: fetchError } = await supabase
      .from('transport_jobs')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
      setLoading(false)
      return
    }
    setJobs((data as TransportJob[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!authLoading) {
      void loadJobs()
    }
  }, [authLoading, user?.id])

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    const channel = supabase
      .channel(`transport:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transport_jobs' },
        () => {
          void loadJobs()
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user?.id])

  async function claimJob(job: TransportJob) {
    if (!user) return
    setError(null)
    setNotice(null)
    const supabase = getSupabaseClient()
    const { error: updateErr } = await supabase
      .from('transport_jobs')
      .update({
        transporter_id: user.id,
        status: 'assigned',
        vehicle_info: vehicleInput.trim() || profile?.vehicle_type || 'Standard commercial carrier',
        freight_quote: quoteInput ? Number(quoteInput) : job.freight_quote,
        tracking_notes: noteInput.trim() || 'Assigned to carrier.',
      })
      .eq('id', job.id)

    if (updateErr) {
      setError(updateErr.message)
      return
    }
    setNotice('Shipment job claimed. Farmer and buyer have been notified.')
    await loadJobs()
  }

  async function advanceJobStatus(job: TransportJob, nextStatus: TransportStatus) {
    setError(null)
    setNotice(null)
    const supabase = getSupabaseClient()
    const { error: updateErr } = await supabase
      .from('transport_jobs')
      .update({
        status: nextStatus,
        tracking_notes: noteInput.trim() || `Status updated to ${nextStatus.replace(/_/g, ' ')}.`,
      })
      .eq('id', job.id)

    if (updateErr) {
      setError(updateErr.message)
      return
    }
    setNotice(`Shipment updated to ${nextStatus.replace(/_/g, ' ')}.`)
    await loadJobs()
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
          title="Sign in to view regional freight & dispatches"
          description="Transporters can claim open farm-to-mandi pickup jobs; farmers and buyers track live delivery progress on their orders."
          actionLabel="Register as Transporter"
          actionTo="/register?role=transporter"
        />
      </section>
    )
  }

  const isTransporter = profile?.role === 'transporter' || profile?.role === 'admin'
  const openJobs = jobs.filter((j) => j.status === 'open')
  const activeJobs = jobs.filter((j) => j.status !== 'open')

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#BFA98D] pb-8 lg:flex-row lg:items-end">
        <div>
          <SectionEyebrow index="TRN" label="Logistics & dispatch" />
          <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
            Transport board
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#2E3A2F]">
            Freight dispatches linked directly to confirmed AgriConnect orders. Updates
            automatically sync to order status and notify both buyer and grower.
          </p>
        </div>

        <dl className="grid grid-cols-2 divide-x divide-[#BFA98D] rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]">
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Open dispatches</dt>
            <dd className="mt-1 font-display text-2xl text-[#C96F4F] tabular-nums">{openJobs.length}</dd>
          </div>
          <div className="px-5 py-3">
            <dt className="text-xs uppercase tracking-[0.08em] text-[#2E3A2F]">Your shipments</dt>
            <dd className="mt-1 font-display text-2xl text-[#2E3A2F] tabular-nums">{activeJobs.length}</dd>
          </div>
        </dl>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} onRetry={loadJobs} />
        </div>
      )}
      {notice && (
        <div className="mt-6">
          <SuccessBanner message={notice} />
        </div>
      )}

      {isTransporter && (
        <div className="mt-6 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2E3A2F]">
            Carrier dispatch defaults (applied when claiming or updating loads)
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Vehicle registration / type">
              <input
                type="text"
                value={vehicleInput}
                onChange={(e) => setVehicleInput(e.target.value)}
                placeholder="e.g. MH-15-TR-4420 (14ft)"
                className="input-field"
              />
            </Field>
            <Field label="Freight quote (INR)">
              <input
                type="number"
                min="0"
                value={quoteInput}
                onChange={(e) => setQuoteInput(e.target.value)}
                placeholder="e.g. 6500"
                className="input-field tabular-nums"
              />
            </Field>
            <Field label="Route / checkpoint note">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="e.g. Loaded at Nashik depot"
                className="input-field"
              />
            </Field>
          </div>
        </div>
      )}

      <div className="mt-8 space-y-10">
        {isTransporter && (
          <div>
            <h2 className="border-b border-[#BFA98D] pb-3 font-display text-2xl text-[#2E3A2F]">
              Open pickup requests
            </h2>
            <div className="mt-4">
              {loading ? (
                <SkeletonRows rows={3} />
              ) : openJobs.length > 0 ? (
                <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                  {openJobs.map((job) => (
                    <div key={job.id} className="grid grid-cols-4 items-center gap-4 py-5 lg:grid-cols-12">
                      <div className="col-span-4 lg:col-span-5">
                        <StatusTag status={job.status} />
                        <h3 className="mt-2 font-display text-2xl text-[#2E3A2F]">
                          {job.cargo_summary}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#2E3A2F]">
                          <MapPin className="size-4 text-[#6B7F5B]" aria-hidden="true" />
                          {job.pickup_location} → {job.dropoff_location}
                        </p>
                      </div>
                      <div className="col-span-2 text-xs text-[#2E3A2F] lg:col-span-4">
                        <p>Posted: {formatShortDate(job.created_at)}</p>
                        {job.estimated_weight_kg && (
                          <p className="mt-1 tabular-nums">Weight: {job.estimated_weight_kg} kg</p>
                        )}
                      </div>
                      <div className="col-span-2 flex justify-end lg:col-span-3">
                        <button
                          type="button"
                          onClick={() => claimJob(job)}
                          className="btn-forest"
                        >
                          <Truck className="size-4" aria-hidden="true" />
                          Claim load
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No open pickup jobs right now"
                  description="When farmers post dispatch requests from confirmed orders, they appear here for verified carriers."
                />
              )}
            </div>
          </div>
        )}

        <div>
          <h2 className="border-b border-[#BFA98D] pb-3 font-display text-2xl text-[#2E3A2F]">
            Active & completed shipments
          </h2>
          <div className="mt-4">
            {loading ? (
              <SkeletonRows rows={3} />
            ) : activeJobs.length > 0 ? (
              <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
                {activeJobs.map((job) => {
                  const isAssignedCarrier = user.id === job.transporter_id
                  return (
                    <div key={job.id} className="grid grid-cols-4 items-center gap-4 py-5 lg:grid-cols-12">
                      <div className="col-span-4 lg:col-span-5">
                        <StatusTag status={job.status} />
                        <h3 className="mt-2 font-display text-2xl text-[#2E3A2F]">
                          {job.cargo_summary}
                        </h3>
                        <p className="mt-1 text-sm text-[#2E3A2F]">
                          {job.pickup_location} → {job.dropoff_location}
                        </p>
                      </div>
                      <div className="col-span-4 text-xs text-[#2E3A2F] lg:col-span-4">
                        <p>Vehicle: {job.vehicle_info || '—'}</p>
                        {job.freight_quote !== null && (
                          <p className="mt-1 tabular-nums">Quote: {formatINR(job.freight_quote)}</p>
                        )}
                        {job.tracking_notes && <p className="mt-1">Log: {job.tracking_notes}</p>}
                      </div>
                      <div className="col-span-4 flex flex-wrap justify-end gap-2 lg:col-span-3">
                        {isAssignedCarrier && job.status === 'assigned' && (
                          <button
                            type="button"
                            onClick={() => advanceJobStatus(job, 'picked_up')}
                            className="btn-forest min-h-[36px] px-3 py-1.5 text-xs"
                          >
                            Mark picked up
                          </button>
                        )}
                        {isAssignedCarrier && job.status === 'picked_up' && (
                          <button
                            type="button"
                            onClick={() => advanceJobStatus(job, 'in_transit')}
                            className="btn-forest min-h-[36px] px-3 py-1.5 text-xs"
                          >
                            Mark in transit
                          </button>
                        )}
                        {isAssignedCarrier && job.status === 'in_transit' && (
                          <button
                            type="button"
                            onClick={() => advanceJobStatus(job, 'delivered')}
                            className="btn-forest min-h-[36px] px-3 py-1.5 text-xs"
                          >
                            Confirm delivery
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                title="No active shipments"
                description="Shipments linked to your orders or assigned to your fleet will appear here with milestone history."
              />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
