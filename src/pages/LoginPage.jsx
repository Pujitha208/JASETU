import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, Shield } from 'lucide-react'
import Button from '../components/ui/Button'
import useAuth from '../hooks/useAuth'
import { getAuthErrorMessage } from '../services/authService'
import { getPostLoginPath } from '../lib/accessControl'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const { signIn, session, role, isLoading: isRestoringSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const validate = () => {
    const errors = {}

    if (!email.trim()) {
      errors.email = 'Enter your email address.'
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = 'Enter a valid email address.'
    }

    if (!password) {
      errors.password = 'Enter your password.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setFormError('')
    if (!validate()) return

    setIsLoading(true)
    try {
      const { profile: nextProfile } = await signIn(email.trim(), password)
      const requestedPath = location.state?.from
      navigate(getPostLoginPath(requestedPath, nextProfile?.role), { replace: true })
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  if (!isRestoringSession && session && role) {
    return <Navigate to={getPostLoginPath(location.state?.from, role)} replace />
  }

  return (
    <div className="relative isolate min-h-[calc(100vh-4rem)] overflow-hidden px-4 py-10 sm:px-6 lg:px-8">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-12 h-72 w-72 -translate-x-1/2 rounded-full bg-accent-500/10 blur-3xl sm:h-96 sm:w-96" />
        <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-primary-700/20 blur-3xl" />
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-5xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-2xl border border-primary-800/70 bg-primary-950/75 shadow-2xl shadow-black/30 backdrop-blur-sm lg:grid-cols-[0.85fr_1.15fr]">
          <div className="hidden flex-col justify-between border-r border-primary-800/60 bg-primary-900/35 p-8 lg:flex">
            <div>
              <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500 text-primary-950">
                <Shield className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-400">
                KshetraSafe
              </p>
              <h2 className="mt-3 text-2xl font-bold leading-tight text-white">
                Coordinated safety for every sacred gathering.
              </h2>
              <p className="mt-4 text-sm leading-6 text-primary-300">
                Authorized operations access for command coordinators and response teams.
              </p>
            </div>
            <p className="text-xs text-primary-500">
              Secure access • Authorized personnel only
            </p>
          </div>

          <div className="p-6 sm:p-8 lg:p-10">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm text-primary-300 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to KshetraSafe
            </Link>

            <div className="mt-8">
              <div className="mb-7 lg:hidden">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500 text-primary-950">
                  <Shield className="h-5 w-5" strokeWidth={2.5} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-400">
                  KshetraSafe
                </p>
              </div>

              <h1 className="text-2xl font-bold text-white sm:text-3xl">Sign in</h1>
              <p className="mt-2 text-sm text-primary-300">
                Enter your authorized account details.
              </p>

              {formError && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                >
                  {formError}
                </div>
              )}

              <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-300">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500"
                      aria-hidden="true"
                    />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value)
                        clearFieldError('email')
                        setFormError('')
                      }}
                      autoComplete="email"
                      inputMode="email"
                      disabled={isLoading}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                      placeholder="name@example.com"
                      className={`h-11 w-full rounded-lg border bg-slate-900 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        fieldErrors.email
                          ? 'border-red-500/70 focus:border-red-500 focus:ring-2 focus:ring-red-500/40'
                          : 'border-slate-700 hover:border-slate-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="email-error" className="mt-1.5 text-xs text-red-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-300">
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500"
                      aria-hidden="true"
                    />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        clearFieldError('password')
                        setFormError('')
                      }}
                      autoComplete="current-password"
                      disabled={isLoading}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                      placeholder="Enter your password"
                      className={`h-11 w-full rounded-lg border bg-slate-900 pl-10 pr-12 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        fieldErrors.password
                          ? 'border-red-500/70 focus:border-red-500 focus:ring-2 focus:ring-red-500/40'
                          : 'border-slate-700 hover:border-slate-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      disabled={isLoading}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-primary-400 transition-colors hover:bg-primary-800/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="password-error" className="mt-1.5 text-xs text-red-400">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  loading={isLoading}
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>

              <p className="mt-6 text-xs text-primary-500">
                Authentication requires Supabase project credentials in <code className="font-mono">.env</code>. Account access is managed by authorized platform administrators.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
