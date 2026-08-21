import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button, Field, Input, Banner } from '../components/ui'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await login(email, password)
      const dest = data.must_change_password
        ? '/changer-mot-de-passe'
        : location.state?.from?.pathname || '/projects'
      navigate(dest, { replace: true })
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.errors?.email?.[0] ||
        "Impossible de se connecter."
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-ink px-4 py-12">
      <div className="text-center">
        <p className="font-display text-4xl font-bold tracking-tight text-bone">
          branch<span className="text-amber">/</span>desk
        </p>
        <p className="mx-auto mt-3 max-w-xs text-sm text-fog">
          Gestion sécurisée des projets et des tâches pour votre équipe de développement.
        </p>
      </div>

      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-ink-line bg-ink-soft p-7 shadow-sm">
          {error && (
            <div className="mb-4">
              <Banner variant="error">{error}</Banner>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Adresse email">
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-fog">
                  <MailIcon />
                </span>
                <Input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="prenom.nom@equipe.dev"
                  disabled={loading}
                  className="pl-10"
                />
              </div>
            </Field>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="block text-xs font-medium uppercase tracking-wide text-fog">
                  Mot de passe
                </span>
                <button type="button" className="text-xs font-medium text-amber hover:underline">
                  Mot de passe oublié ?
                </button>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-fog">
                  <LockIcon />
                </span>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={loading}
                  className="pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-fog hover:text-bone"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
            </div>

            <Button type="submit" disabled={loading} className="mt-2 w-full">
              {loading ? 'Connexion…' : 'Se connecter'}
              {!loading && <ArrowIcon />}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-fog">
            <span className="h-px flex-1 bg-ink-line" />
            ou continuer avec
            <span className="h-px flex-1 bg-ink-line" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-md border border-ink-line py-2.5 text-sm font-medium text-bone opacity-60"
            >
              Google
            </button>
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-md border border-ink-line py-2.5 text-sm font-medium text-bone opacity-60"
            >
              Microsoft
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-fog">
          Compte créé par un manager ? Utilisez le mot de passe temporaire reçu.
        </p>
      </div>
    </div>
  )
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <rect x="4" y="11" width="16" height="9" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function EyeIcon({ open }) {
  if (!open) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    )
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.24 4.24M6.6 6.7C4 8.3 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1.1M17.4 17.4C19.6 15.9 22 12 22 12s-1.2-2.4-3.3-4.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
