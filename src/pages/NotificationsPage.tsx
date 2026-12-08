import { useState } from 'react'
import { ArrowRight, Bell, CheckCheck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Link } from '../lib/router'
import { formatShortDate } from '../lib/supabase'
import { EmptyState, SectionEyebrow, SkeletonRows, StatusTag } from '../components/ui/Primitives'

export function NotificationsPage() {
  const {
    user,
    loading,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  if (loading) {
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
          title="Sign in to view notifications"
          description="Real-time order updates, dispatch alerts, verification reviews, and support replies stream directly to your signed-in session."
          actionLabel="Sign in"
          actionTo="/login"
        />
      </section>
    )
  }

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.is_read) : notifications

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#BFA98D] pb-6 sm:flex-row sm:items-end">
        <div>
          <SectionEyebrow index="NTF" label="Supabase Realtime" />
          <h1 className="mt-3 font-display text-4xl text-[#2E3A2F] sm:text-5xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-[#2E3A2F] tabular-nums">
            {unreadCount} unread {unreadCount === 1 ? 'alert' : 'alerts'} · Live database channel active
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            aria-pressed={filter === 'all'}
            className={`rounded-[2px] border px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
              filter === 'all'
                ? 'border-[#2E3A2F] bg-[#2E3A2F] text-[#F8F6EE]'
                : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F]'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            aria-pressed={filter === 'unread'}
            className={`rounded-[2px] border px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] ${
              filter === 'unread'
                ? 'border-[#2E3A2F] bg-[#2E3A2F] text-[#F8F6EE]'
                : 'border-[#BFA98D] bg-[#F8F6EE] text-[#2E3A2F]'
            }`}
          >
            Unread ({unreadCount})
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
            >
              <CheckCheck className="size-4 text-[#6B7F5B]" aria-hidden="true" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        {visible.length > 0 ? (
          <div className="divide-y divide-[#BFA98D] border-b border-[#BFA98D]">
            {visible.map((item) => (
              <article
                key={item.id}
                className={`grid grid-cols-4 items-center gap-4 px-4 py-5 lg:grid-cols-12 ${
                  item.is_read ? 'bg-[#F8F6EE]' : 'bg-[#D9C9B2]/55'
                }`}
              >
                <div className="col-span-4 flex items-start gap-3 lg:col-span-8">
                  <Bell
                    className={`mt-1 size-4 shrink-0 ${
                      item.is_read ? 'text-[#6B7F5B]' : 'text-[#C96F4F]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusTag status={item.kind} />
                      {!item.is_read && (
                        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2E3A2F]">
                          Unread
                        </span>
                      )}
                      <span className="text-xs text-[#2E3A2F] tabular-nums">
                        {formatShortDate(item.created_at)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl text-[#2E3A2F]">{item.title}</h2>
                    <p className="mt-1 text-sm text-[#2E3A2F]">{item.body}</p>
                  </div>
                </div>

                <div className="col-span-4 flex flex-wrap justify-end gap-2 lg:col-span-4">
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(item.id)}
                      className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                    >
                      Mark read
                    </button>
                  )}
                  <Link
                    to={item.link_path || '/orders'}
                    onClick={() => {
                      if (!item.is_read) void markNotificationRead(item.id)
                    }}
                    className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                  >
                    Open
                    <ArrowRight className="size-3.5 text-[#C96F4F]" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description="Alerts appear automatically when orders are placed, confirmed, dispatched, or reviewed."
          />
        )}
      </div>
    </section>
  )
}
