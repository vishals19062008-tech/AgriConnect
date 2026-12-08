import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, PackageCheck, Sprout, Truck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Link, useRouter } from '../lib/router'
import type { UserRole } from '../types/agriconnect'
import { ErrorBanner, Field, SectionEyebrow, SuccessBanner } from '../components/ui/Primitives'

type RegisterRole = Exclude<UserRole, 'admin'>

const roleOptions: {
  value: RegisterRole
  title: string
  summary: string
  icon: typeof Sprout
}[] = [
  {
    value: 'farmer',
    title: 'Farmer / Grower',
    summary: 'Publish lots, upload harvest photos, confirm orders, and dispatch freight.',
    icon: Sprout,
  },
  {
    value: 'buyer',
    title: 'Wholesale Buyer',
    summary: 'Inspect verified origin listings, place lot orders, and track delivery.',
    icon: PackageCheck,
  },
  {
    value: 'transporter',
    title: 'Freight Transporter',
    summary: 'Claim open pickup jobs, record vehicle capacity, and update transit logs.',
    icon: Truck,
  },
]

export function LoginPage() {
  const { signIn } = useAuth()
  const { navigate } = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!email.trim() || !password) {
      setError('Enter both your email address and password.')
      return
    }
    setSubmitting(true)
    const result = await signIn(email, password)
    setSubmitting(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate('/marketplace')
  }

  return (
    <section className="mx-auto grid max-w-[1400px] grid-cols-4 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-16">
      <div className="col-span-4 lg:col-span-5 lg:pr-8">
        <SectionEyebrow index="01" label="Account access" />
        <h1 className="mt-4 font-display text-4xl leading-tight text-[#2E3A2F] sm:text-5xl">
          Sign in to your trade workspace.
        </h1>
        <p className="mt-4 text-base leading-7 text-[#2E3A2F]">
          Access your live AgriConnect orders, harvest listings, freight dispatches,
          and real-time notifications.
        </p>

        <div className="mt-8 border-t border-[#BFA98D] pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2E3A2F]">
            New to the exchange?
          </p>
          <p className="mt-2 text-sm text-[#2E3A2F]">
            Register as a farmer, wholesale buyer, or regional transporter in under two minutes.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/register?role=farmer" className="btn-secondary">
              Register as Farmer
            </Link>
            <Link to="/register?role=buyer" className="btn-secondary">
              Register as Buyer
            </Link>
          </div>
        </div>
      </div>

      <div className="col-span-4 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-6 sm:p-8 lg:col-span-7">
        <h2 className="font-display text-2xl text-[#2E3A2F]">Credentials</h2>
        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {error && <ErrorBanner message={error} />}

          <Field label="Email address">
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              required
              className="input-field"
            />
          </Field>

          <Field label="Password">
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="input-field"
            />
          </Field>

          <div className="pt-2">
            <button type="submit" disabled={submitting} className="btn-accent w-full">
              {submitting ? 'Signing in...' : 'Sign in to AgriConnect'}
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export function RegisterPage() {
  const { signUp } = useAuth()
  const { search, navigate } = useRouter()
  const params = new URLSearchParams(search)
  const initialRoleParam = params.get('role')
  const initialRole: RegisterRole =
    initialRoleParam === 'farmer' || initialRoleParam === 'transporter'
      ? initialRoleParam
      : 'buyer'

  const [role, setRole] = useState<RegisterRole>(initialRole)
  const [fullName, setFullName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [district, setDistrict] = useState('')
  const [stateName, setStateName] = useState('')
  const [vehicleType, setVehicleType] = useState('')
  const [capacityKg, setCapacityKg] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setConfirmationMessage(null)

    if (!fullName.trim() || !email.trim() || !phone.trim() || !district.trim() || !stateName.trim()) {
      setError('Complete all required name, contact, and regional fields.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    setSubmitting(true)
    const result = await signUp({
      email,
      password,
      role,
      fullName,
      businessName,
      phone,
      district,
      state: stateName,
      vehicleType,
      capacityKg: capacityKg ? Number(capacityKg) : null,
    })
    setSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    if (result.needsEmailConfirmation) {
      setConfirmationMessage(
        'Account created. Check your email inbox to confirm your address before signing in.',
      )
      return
    }

    navigate(
      role === 'farmer' ? '/farmer' : role === 'transporter' ? '/transport' : '/buyer',
    )
  }

  return (
    <section className="mx-auto grid max-w-[1400px] grid-cols-4 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-16">
      <div className="col-span-4 lg:col-span-4">
        <SectionEyebrow index="01" label="Onboarding" />
        <h1 className="mt-4 font-display text-4xl leading-tight text-[#2E3A2F]">
          Create a verified trade account.
        </h1>
        <p className="mt-4 text-sm leading-6 text-[#2E3A2F]">
          Profiles are stored in Supabase Postgres with role-scoped Row Level
          Security. New farmer and transporter profiles start as pending until
          reviewed by an administrator.
        </p>

        <div className="mt-8 border-t border-[#BFA98D] pt-5 text-sm text-[#2E3A2F]">
          <p className="font-semibold">Already registered?</p>
          <Link to="/login" className="btn-secondary mt-3">
            Sign in instead
          </Link>
        </div>
      </div>

      <div className="col-span-4 rounded-[2px] border border-[#BFA98D] bg-[#D9C9B2] p-6 sm:p-8 lg:col-span-8">
        <h2 className="font-display text-2xl text-[#2E3A2F]">Select role & details</h2>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Account role">
          {roleOptions.map((item) => {
            const active = role === item.value
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRole(item.value)}
                className={`flex flex-col items-start rounded-[2px] border p-4 text-left transition-colors duration-150 ${
                  active
                    ? 'border-[#C96F4F] bg-[#F8F6EE]'
                    : 'border-[#BFA98D] bg-[#D9C9B2] hover:bg-[#F8F6EE]/60'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <item.icon
                    className={`size-5 ${active ? 'text-[#C96F4F]' : 'text-[#6B7F5B]'}`}
                    aria-hidden="true"
                  />
                  {active && <Check className="size-4 text-[#C96F4F]" aria-hidden="true" />}
                </div>
                <span className="mt-3 text-sm font-semibold text-[#2E3A2F]">{item.title}</span>
                <span className="mt-1 text-xs leading-5 text-[#2E3A2F]">{item.summary}</span>
              </button>
            )
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
          {error && <ErrorBanner message={error} />}
          {confirmationMessage && <SuccessBanner message={confirmationMessage} />}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Full name *">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rajesh Deshmukh"
                className="input-field"
              />
            </Field>
            <Field label={role === 'farmer' ? 'Farm or FPO name' : role === 'transporter' ? 'Fleet / carrier name' : 'Company / mandi name'}>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Optional organization name"
                className="input-field"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Email address *">
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="input-field"
              />
            </Field>
            <Field label="Phone number *">
              <input
                type="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98000 00000"
                className="input-field"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="District / city *">
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Nashik"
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

          {role === 'transporter' && (
            <div className="grid grid-cols-1 gap-5 border-t border-[#BFA98D] pt-5 sm:grid-cols-2">
              <Field label="Vehicle type">
                <input
                  type="text"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  placeholder="e.g. 14ft insulated truck"
                  className="input-field"
                />
              </Field>
              <Field label="Payload capacity (kg)">
                <input
                  type="number"
                  min="100"
                  value={capacityKg}
                  onChange={(e) => setCapacityKg(e.target.value)}
                  placeholder="e.g. 3500"
                  className="input-field"
                />
              </Field>
            </div>
          )}

          <Field label="Password *" hint="Minimum 8 characters">
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="input-field"
            />
          </Field>

          <div className="pt-2">
            <button type="submit" disabled={submitting} className="btn-accent w-full">
              {submitting ? 'Creating account...' : `Register as ${role}`}
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
