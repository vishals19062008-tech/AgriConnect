import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabaseClient, isSupabaseConfigured } from './supabase'
import type { NotificationItem, Profile, UserRole } from '../types/agriconnect'

type SignUpPayload = {
  email: string
  password: string
  role: Exclude<UserRole, 'admin'>
  fullName: string
  businessName: string
  phone: string
  district: string
  state: string
  vehicleType?: string
  capacityKg?: number | null
}

type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  notifications: NotificationItem[]
  unreadCount: number
  refreshProfile: () => Promise<void>
  refreshNotifications: () => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (payload: SignUpPayload) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (data) {
      setProfile(data as Profile)
    } else {
      setProfile(null)
    }
  }, [])

  const loadNotifications = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (data) {
      setNotifications(data as NotificationItem[])
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    const supabase = getSupabaseClient()
    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      if (data.session?.user) {
        await Promise.all([
          loadProfile(data.session.user.id),
          loadNotifications(data.session.user.id),
        ])
      }
      if (active) setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!active) return
        setSession(nextSession)
        if (nextSession?.user) {
          await Promise.all([
            loadProfile(nextSession.user.id),
            loadNotifications(nextSession.user.id),
          ])
        } else {
          setProfile(null)
          setNotifications([])
        }
        if (active) setLoading(false)
      },
    )

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [loadNotifications, loadProfile])

  useEffect(() => {
    if (!isSupabaseConfigured || !session?.user) return
    const supabase = getSupabaseClient()
    const userId = session.user.id

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const next = payload.new as NotificationItem
            setNotifications((prev) => [next, ...prev.filter((item) => item.id !== next.id)])
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as NotificationItem
            setNotifications((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item)),
            )
          } else if (payload.eventType === 'DELETE') {
            const removed = payload.old as { id: string }
            setNotifications((prev) => prev.filter((item) => item.id !== removed.id))
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [session?.user])

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadProfile(session.user.id)
    }
  }, [loadProfile, session?.user])

  const refreshNotifications = useCallback(async () => {
    if (session?.user) {
      await loadNotifications(session.user.id)
    }
  }, [loadNotifications, session?.user])

  const markNotificationRead = useCallback(async (id: string) => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_read: true } : item)),
    )
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user) return
    const supabase = getSupabaseClient()
    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })))
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', session.user.id)
      .eq('is_read', false)
  }, [session?.user])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase environment variables are missing.' }
    }
    const supabase = getSupabaseClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    return { error: error ? error.message : null }
  }, [])

  const signUp = useCallback(async (payload: SignUpPayload) => {
    if (!isSupabaseConfigured) {
      return {
        error: 'Supabase environment variables are missing.',
        needsEmailConfirmation: false,
      }
    }
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        data: {
          role: payload.role,
          full_name: payload.fullName.trim(),
          business_name: payload.businessName.trim(),
          phone: payload.phone.trim(),
          district: payload.district.trim(),
          state: payload.state.trim(),
          vehicle_type: payload.vehicleType?.trim() ?? '',
          capacity_kg: payload.capacityKg ?? null,
        },
      },
    })

    if (error) {
      return { error: error.message, needsEmailConfirmation: false }
    }

    const needsEmailConfirmation = Boolean(data.user && !data.session)
    if (data.session?.user) {
      await loadProfile(data.session.user.id)
      await loadNotifications(data.session.user.id)
    }
    return { error: null, needsEmailConfirmation }
  }, [loadNotifications, loadProfile])

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    await supabase.auth.signOut()
    setProfile(null)
    setNotifications([])
  }, [])

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      notifications,
      unreadCount,
      refreshProfile,
      refreshNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      signIn,
      signUp,
      signOut,
    }),
    [
      loading,
      markAllNotificationsRead,
      markNotificationRead,
      notifications,
      profile,
      refreshNotifications,
      refreshProfile,
      session,
      signIn,
      signOut,
      signUp,
      unreadCount,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
