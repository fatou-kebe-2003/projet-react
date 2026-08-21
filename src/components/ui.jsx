export function Button({ variant = 'primary', className = '', children, ...props }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed'
  const variants = {
    primary: 'bg-amber text-white hover:bg-amber/90',
    ghost: 'bg-transparent text-bone border border-ink-line hover:border-fog hover:bg-ink-soft',
    danger: 'bg-coral-soft text-coral border border-coral/30 hover:bg-coral/20',
    subtle: 'bg-ink-soft text-fog hover:text-bone border border-ink-line',
  }
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

const STATUS_META = {
  unassigned: { label: 'Non assignée', color: 'text-fog', dot: 'bg-fog', bg: 'bg-ink-soft' },
  assigned: { label: 'Assignée', color: 'text-violet', dot: 'bg-violet', bg: 'bg-violet-soft' },
  in_progress: { label: 'En cours', color: 'text-amber', dot: 'bg-amber', bg: 'bg-amber-soft' },
  done: { label: 'Terminée', color: 'text-signal', dot: 'bg-signal', bg: 'bg-signal-soft' },
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.unassigned
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-mono ${meta.color} ${meta.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  )
}

const ROLE_META = {
  manager: { label: 'Manager', color: 'text-coral', bg: 'bg-coral-soft' },
  lead_dev: { label: 'Lead Dev', color: 'text-amber', bg: 'bg-amber-soft' },
  developer: { label: 'Développeur', color: 'text-signal', bg: 'bg-signal-soft' },
}

export function RoleBadge({ role }) {
  const meta = ROLE_META[role] || { label: role, color: 'text-fog', bg: 'bg-ink-soft' }
  return (
    <span className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${meta.color} ${meta.bg}`}>
      {meta.label}
    </span>
  )
}

export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`rounded-lg border border-ink-line bg-ink-soft shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-fog">
        {label}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-coral">{error}</span>}
    </label>
  )
}

export function Input(props) {
  return (
    <input
      className="w-full rounded-md border border-ink-line bg-ink px-3 py-2 text-sm text-bone placeholder:text-fog/60 focus:border-amber focus:outline-none"
      {...props}
    />
  )
}

export function Select(props) {
  return (
    <select
      className="w-full rounded-md border border-ink-line bg-ink px-3 py-2 text-sm text-bone focus:border-amber focus:outline-none"
      {...props}
    />
  )
}

export function Textarea(props) {
  return (
    <textarea
      className="w-full rounded-md border border-ink-line bg-ink px-3 py-2 text-sm text-bone placeholder:text-fog/60 focus:border-amber focus:outline-none"
      {...props}
    />
  )
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-lg border border-ink-line bg-ink-soft p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-bone">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="rounded p-1 text-fog hover:bg-ink hover:text-bone"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Spinner({ className = '' }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-fog/30 border-t-amber ${className}`}
    />
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-ink-line px-6 py-16 text-center">
      <p className="font-display text-base font-medium text-bone">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-sm text-fog">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Banner({ variant = 'error', children }) {
  const variants = {
    error: 'border-coral/30 bg-coral-soft text-coral',
    success: 'border-signal/30 bg-signal-soft text-signal',
    info: 'border-violet/30 bg-violet-soft text-violet',
  }
  return (
    <div className={`rounded-md border px-3.5 py-2.5 text-sm ${variants[variant]}`}>
      {children}
    </div>
  )
}
