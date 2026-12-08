import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Clock, PackageX, ShieldCheck } from 'lucide-react'
import { Link } from '../../lib/router'

export function SectionEyebrow({
  index,
  label,
  tone = 'canvas',
}: {
  index?: string
  label: string
  tone?: 'canvas' | 'dark'
}) {
  return (
    <div className="flex items-center gap-3">
      {index && (
        <span
          className={`inline-block rounded-[2px] border px-1.5 py-0.5 text-[11px] font-semibold tracking-[0.12em] tabular-nums ${
            tone === 'dark'
              ? 'border-[#C96F4F] text-[#F8F6EE]'
              : 'border-[#6B7F5B] text-[#2E3A2F]'
          }`}
        >
          {index}
        </span>
      )}
      <span
        className={`text-xs font-semibold uppercase tracking-[0.14em] ${
          tone === 'dark' ? 'text-[#D9C9B2]' : 'text-[#2E3A2F]'
        }`}
      >
        {label}
      </span>
    </div>
  )
}

export function StatusTag({
  status,
}: {
  status: string
}) {
  const normalized = status.toLowerCase()
  let borderClass = 'border-[#6B7F5B]'
  let bgClass = 'bg-[#F8F6EE]'
  let textClass = 'text-[#2E3A2F]'
  let icon = <Clock className="size-3.5 text-[#6B7F5B]" aria-hidden="true" />

  if (['verified', 'delivered', 'active', 'resolved'].includes(normalized)) {
    borderClass = 'border-[#6B7F5B]'
    bgClass = 'bg-[#D9C9B2]'
    icon = <CheckCircle2 className="size-3.5 text-[#2E3A2F]" aria-hidden="true" />
  } else if (['confirmed', 'ready_for_pickup', 'assigned', 'in_transit', 'picked_up', 'in_review'].includes(normalized)) {
    borderClass = 'border-[#C96F4F]'
    bgClass = 'bg-[#F8F6EE]'
    icon = <ShieldCheck className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
  } else if (['cancelled', 'rejected', 'sold_out', 'archived'].includes(normalized)) {
    borderClass = 'border-[#2E3A2F]'
    bgClass = 'bg-[#2E3A2F]'
    textClass = 'text-[#F8F6EE]'
    icon = <AlertCircle className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 text-xs font-semibold uppercase tracking-[0.06em] ${borderClass} ${bgClass} ${textClass}`}
    >
      {icon}
      {status.replace(/_/g, ' ')}
    </span>
  )
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: {
  title: string
  description: string
  actionLabel?: string
  actionTo?: string
  onAction?: () => void
}) {
  return (
    <div className="rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2]/45 px-6 py-12 text-left">
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[2px] border border-[#6B7F5B] bg-[#F8F6EE] text-[#2E3A2F]">
          <PackageX className="size-5 text-[#6B7F5B]" aria-hidden="true" />
        </span>
        <div className="max-w-xl">
          <h3 className="font-display text-2xl text-[#2E3A2F]">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-[#2E3A2F]">{description}</p>
          {actionLabel && actionTo && (
            <Link to={actionTo} className="btn-secondary mt-5">
              {actionLabel}
            </Link>
          )}
          {actionLabel && onAction && !actionTo && (
            <button type="button" onClick={onAction} className="btn-secondary mt-5">
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-[#C96F4F] bg-[#D9C9B2] px-4 py-3 text-sm text-[#2E3A2F]"
    >
      <div className="flex items-center gap-3">
        <AlertCircle className="size-4 shrink-0 text-[#C96F4F]" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary min-h-[36px] px-3 py-1 text-xs">
          Retry
        </button>
      )}
    </div>
  )
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-[2px] border border-[#6B7F5B] bg-[#D9C9B2] px-4 py-3 text-sm text-[#2E3A2F]"
    >
      <CheckCircle2 className="size-4 shrink-0 text-[#2E3A2F]" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="grid grid-cols-4 items-center gap-4 border-b border-[#BFA98D] py-4 lg:grid-cols-12"
        >
          <div className="skeleton-block col-span-2 h-5 lg:col-span-4" />
          <div className="skeleton-block col-span-1 h-4 lg:col-span-3" />
          <div className="skeleton-block col-span-1 h-4 lg:col-span-3" />
          <div className="skeleton-block hidden h-4 lg:col-span-2 lg:block" />
        </div>
      ))}
    </div>
  )
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-[#2E3A2F]">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <span className="mt-1 block text-xs text-[#2E3A2F]">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-xs font-medium text-[#2E3A2F] underline decoration-[#C96F4F] underline-offset-2">
          {error}
        </span>
      )}
    </label>
  )
}
