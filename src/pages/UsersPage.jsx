import { useEffect, useMemo, useState } from 'react'
import * as usersApi from '../api/users'
import { errorMessage, roleOf, userName } from '../api/normalize'
import {
  Button,
  Field,
  Input,
  Select,
  Modal,
  RoleBadge,
  Spinner,
  Banner,
  EmptyState,
} from '../components/ui'

const CARD_TONE_CLASSES = ['bg-amber-soft', 'bg-violet-soft', 'bg-signal-soft', 'bg-coral-soft']

const TODAY = new Date().toLocaleDateString('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export default function UsersPage() {
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [tab, setTab] = useState('active')
  const [search, setSearch] = useState('')

  function refresh() {
    usersApi
      .listUsers()
      .then((data) => {
        console.log('Utilisateurs reçus depuis Laravel :', data)
        setUsers(Array.isArray(data) ? data : [])
      })
      .catch((err) =>
        setError(err.response?.data?.message || 'Impossible de charger l\'équipe.')
      )
  }

  useEffect(refresh, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()

    return (users || [])
      .filter((u) => {
        // Certains backends renvoient is_active, d'autres active.
        // Si le champ est absent, on considère l'utilisateur comme actif
        // afin qu'il apparaisse dans l'onglet "Actifs".
        const active = u.is_active ?? u.active ?? true
        return tab === 'active' ? Boolean(active) : !Boolean(active)
      })
      .filter((u) => {
        const name = userName(u).toLowerCase()
        const email = String(u.email ?? '').toLowerCase()
        return !term || name.includes(term) || email.includes(term)
      })
  }, [users, tab, search])

  async function toggleActive(user) {
    setBusyId(user.id)
    try {
      const active = user.is_active ?? user.active ?? true
      const updated = await (active ? usersApi.deactivateUser : usersApi.reactivateUser)(user.id)
      setUsers((prev) => (Array.isArray(prev) ? prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)) : prev))
    } catch {
      setError("Action impossible sur cet utilisateur.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-bone">Équipe</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-fog">
            {TODAY}
            <ChevronIcon />
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ Nouvel utilisateur</Button>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 rounded-md border border-ink-line bg-ink-soft p-1">
          <button
            onClick={() => setTab('active')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'active' ? 'bg-amber-soft text-amber' : 'text-fog hover:text-bone'
            }`}
          >
            Actifs
          </button>
          <button
            onClick={() => setTab('inactive')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'inactive' ? 'bg-amber-soft text-amber' : 'text-fog hover:text-bone'
            }`}
          >
            Désactivés
          </button>
        </div>

        <div className="relative w-full max-w-xs">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-fog">
            <SearchIcon />
          </span>
          <Input
            placeholder="Rechercher un membre"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <Banner variant="error">{error}</Banner>
        </div>
      )}

      {!users && !error && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}

      {users && filtered.length === 0 && (
        <EmptyState title="Aucun utilisateur" description="Aucun membre dans cette liste." />
      )}

      {users && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((user, i) => {
            const toneClass = CARD_TONE_CLASSES[i % CARD_TONE_CLASSES.length]
            return (
              <div key={user.id} className={`rounded-xl ${toneClass} p-5`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-base font-semibold text-bone">
                    {userName(user)}
                  </p>
                  <RoleBadge role={roleOf(user)} />
                </div>
                <p className="mt-1.5 truncate font-mono text-xs text-bone/60">{user.email}</p>

                {roleOf(user) !== 'manager' && (
                  <div className="mt-4">
                    <button
                      disabled={busyId === user.id}
                      onClick={() => toggleActive(user)}
                      className="rounded-md bg-ink-soft px-3 py-1.5 text-xs font-semibold text-bone hover:bg-white disabled:opacity-50"
                    >
                      {(user.is_active ?? user.active ?? true) ? 'Désactiver' : 'Réactiver'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <CreateUserModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => {
          refresh()
        }}
      />
    </div>
  )
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CreateUserModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('developer')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await usersApi.createUser({ name, email, role })
      setResult(data)
      onCreated()
    } catch (err) {
      setError(errorMessage(err, "Impossible de créer l'utilisateur."))
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    setName('')
    setEmail('')
    setRole('developer')
    setResult(null)
    setError('')
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="Nouvel utilisateur">
      {result ? (
        <div className="flex flex-col gap-4">
          <Banner variant="success">Utilisateur créé avec succès.</Banner>
          <div className="rounded-md border border-ink-line bg-ink p-4">
            <p className="text-xs uppercase tracking-wide text-fog">Mot de passe temporaire</p>
            <p className="mt-1 font-mono text-lg text-amber">{result.temporary_password}</p>
            <p className="mt-2 text-xs text-fog">
              Communiquez-le à {userName(result.user)} — il ne sera plus affiché après cet écran.
            </p>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleClose}>Terminé</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <Banner variant="error">{error}</Banner>}
          <Field label="Nom complet">
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Rôle">
            <Select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="developer">Développeur</option>
              <option value="lead_dev">Lead Dev</option>
            </Select>
          </Field>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Création…' : "Créer l'utilisateur"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
