import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as projectsApi from '../api/projects'
import * as tasksApi from '../api/tasks'
import * as authApi from '../api/auth'
import { Button, EmptyState, Field, Input, Textarea, Select, Modal, Spinner, Banner } from '../components/ui'
import { errorMessage, numericId, roleOf, userName } from '../api/normalize'

const CARD_TONE_CLASSES = ['bg-amber-soft', 'bg-violet-soft', 'bg-signal-soft', 'bg-coral-soft']

const TODAY = new Date().toLocaleDateString('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

// Même normalisation que ProjectDetailPage.jsx : certains backends /
// certaines réponses renvoient le lead dev sous des clés différentes
// (lead_dev_id, leadDevId, ou uniquement via l'objet lead_dev/leadDev).
function normalizeProject(project) {
  if (!project) return project
  const memberIds = Array.isArray(project.member_ids)
    ? project.member_ids.map(numericId).filter((id) => id !== null)
    : Array.isArray(project.members)
      ? project.members.map((m) => numericId(m.id)).filter((id) => id !== null)
      : []
  return {
    ...project,
    id: numericId(project.id) ?? project.id,
    lead_dev_id:
      numericId(project.lead_dev_id ?? project.leadDevId) ??
      numericId(project.lead_dev?.id ?? project.leadDev?.id),
    member_ids: memberIds,
  }
}

function formatTime(value) {
  if (!value) return null
  return new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
}

export default function TasksPage() {
  const { user, isLeadDev } = useAuth()
  const [projects, setProjects] = useState(null)
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [tab, setTab] = useState('active')
  const [search, setSearch] = useState('')

  const myLeadProjects = (projects || []).filter(
    (p) => numericId(p.lead_dev_id) === numericId(user?.id)
  )

  function refresh() {
    setError('')
    projectsApi
      .listProjects()
      .then((projectList) => {
        const safeProjects = (Array.isArray(projectList) ? projectList : []).map(normalizeProject)
        setProjects(safeProjects)
        return Promise.all(
          safeProjects.map((project) =>
            tasksApi
              .listTasks(project.id)
              .then((list) => (Array.isArray(list) ? list : []).map((task) => ({ task, project })))
              .catch(() => [])
          )
        )
      })
      .then((perProject) => setItems(perProject.flat()))
      .catch((err) => setError(errorMessage(err, 'Impossible de charger les tâches.')))
  }

  useEffect(refresh, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (items || [])
      .filter(({ task }) => (tab === 'active' ? task.status !== 'done' : task.status === 'done'))
      .filter(
        ({ task, project }) =>
          !term ||
          task.title.toLowerCase().includes(term) ||
          project.name.toLowerCase().includes(term)
      )
  }, [items, tab, search])

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-bone">Tâches</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-fog">
            {TODAY}
            <ChevronIcon />
          </p>
        </div>
        {isLeadDev && myLeadProjects.length > 0 && (
          <Button onClick={() => setModalOpen(true)}>+ Nouvelle tâche</Button>
        )}
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 rounded-md border border-ink-line bg-ink-soft p-1">
          <button
            onClick={() => setTab('active')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'active' ? 'bg-amber-soft text-amber' : 'text-fog hover:text-bone'
            }`}
          >
            Actives
          </button>
          <button
            onClick={() => setTab('done')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'done' ? 'bg-amber-soft text-amber' : 'text-fog hover:text-bone'
            }`}
          >
            Terminées
          </button>
        </div>

        <div className="relative w-full max-w-xs">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-fog">
            <SearchIcon />
          </span>
          <Input
            placeholder="Rechercher une tâche"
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

      {!items && !error && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}

      {items && filtered.length === 0 && (
        <EmptyState
          title="Aucune tâche"
          description={
            tab === 'active'
              ? "Aucune tâche active pour le moment."
              : "Aucune tâche terminée pour le moment."
          }
        />
      )}

      {items && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ task, project }, i) => (
            <TaskPastelCard
              key={task.id}
              task={task}
              project={project}
              toneClass={CARD_TONE_CLASSES[i % CARD_TONE_CLASSES.length]}
              onChanged={refresh}
            />
          ))}
        </div>
      )}

      {isLeadDev && (
        <CreateTaskModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          projects={myLeadProjects}
          onCreated={() => {
            setModalOpen(false)
            refresh()
          }}
        />
      )}
    </div>
  )
}

function TaskPastelCard({ task, project, toneClass, onChanged }) {
  const { user, isLeadDev, isDeveloper } = useAuth()
  const [open, setOpen] = useState(false)
  const [assignTo, setAssignTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const developers = (project.members || []).filter((m) => roleOf(m) === 'developer')

  const isProjectLeadDev = isLeadDev && numericId(project.lead_dev_id) === numericId(user?.id)
  const isMine = numericId(task.assigned_to) === numericId(user?.id)
  const canManualAssign = isProjectLeadDev && task.status === 'unassigned'
  const canTake = isDeveloper && task.status === 'unassigned'
  const canStart = isDeveloper && isMine && task.status === 'assigned'
  const canComplete = isDeveloper && isMine && ['assigned', 'in_progress'].includes(task.status)
  const canBranch = isDeveloper && isMine && project.github_repo && !task.github_branch

  async function run(action) {
    setError('')
    setLoading(true)
    try {
      await action()
      onChanged()
    } catch (err) {
      setError(errorMessage(err, 'Action impossible.'))
    } finally {
      setLoading(false)
    }
  }

  async function handleGithub() {
    if (!user?.github_username) {
      setError('')
      try {
        const { url } = await authApi.githubRedirectUrl()
        window.location.href = url
      } catch {
        setError('Impossible de démarrer la connexion GitHub.')
      }
      return
    }
    run(() => tasksApi.createBranch(task.id))
  }

  const hasActions = canManualAssign || canTake || canStart || canComplete || canBranch

  return (
    <div className={`rounded-xl ${toneClass} p-5`}>
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          disabled={!canComplete || loading}
          onClick={() => canComplete && run(() => tasksApi.completeTask(task.id))}
          aria-label={task.status === 'done' ? 'Tâche terminée' : 'Marquer comme terminée'}
          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
            task.status === 'done'
              ? 'border-signal bg-signal text-white'
              : 'border-bone/30 bg-white/70'
          } ${canComplete ? 'cursor-pointer' : 'cursor-default'}`}
        >
          {task.status === 'done' && <CheckIcon />}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-semibold text-bone">{task.title}</p>
          <Link to={`/projects/${project.id}`} className="text-xs text-bone/60 hover:underline">
            {project.name}
          </Link>
        </div>

        {hasActions && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="shrink-0 rounded px-1 text-bone/60 hover:text-bone"
            aria-label="Actions"
          >
            ⋯
          </button>
        )}
      </div>

      {task.description && (
        <p className="mt-2 line-clamp-2 text-xs text-bone/70">{task.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-bone/60">
        {task.planned_start_date && <span>{formatTime(task.planned_start_date)}</span>}
        {task.assignee && <span>→ {userName(task.assignee)}</span>}
        {task.github_branch && <span>⎇ {task.github_branch}</span>}
      </div>

      {error && (
        <div className="mt-2 rounded-md bg-coral-soft px-2.5 py-1.5 text-xs text-coral">{error}</div>
      )}

      {open && hasActions && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-bone/10 pt-3">
          {canManualAssign && (
            <>
              <select
                value={assignTo}
                onChange={(e) => setAssignTo(e.target.value)}
                className="rounded-md border border-bone/20 bg-white/80 px-2 py-1.5 text-xs text-bone focus:outline-none"
              >
                <option value="">Assigner à…</option>
                {developers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {userName(d)}
                  </option>
                ))}
              </select>
              <button
                disabled={!assignTo || loading}
                onClick={() => run(() => tasksApi.assignTask(task.id, numericId(assignTo)))}
                className="rounded-md bg-white/80 px-3 py-1.5 text-xs font-semibold text-bone hover:bg-white disabled:opacity-50"
              >
                Assigner
              </button>
            </>
          )}

          {canTake && (
            <button
              disabled={loading}
              onClick={() => run(() => tasksApi.takeTask(task.id))}
              className="rounded-md bg-white/80 px-3 py-1.5 text-xs font-semibold text-bone hover:bg-white disabled:opacity-50"
            >
              Prendre la tâche
            </button>
          )}

          {canStart && (
            <button
              disabled={loading}
              onClick={() => run(() => tasksApi.startTask(task.id))}
              className="rounded-md bg-white/80 px-3 py-1.5 text-xs font-semibold text-bone hover:bg-white disabled:opacity-50"
            >
              Démarrer
            </button>
          )}

          {canBranch && (
            <button
              disabled={loading}
              onClick={handleGithub}
              className="rounded-md bg-white/80 px-3 py-1.5 text-xs font-semibold text-bone hover:bg-white disabled:opacity-50"
            >
              {user?.github_username ? 'Créer la branche' : 'Connecter GitHub'}
            </button>
          )}
        </div>
      )}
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

function CheckIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CreateTaskModal({ open, onClose, projects, onCreated }) {
  const [projectId, setProjectId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [plannedStartDate, setPlannedStartDate] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && projects.length > 0 && !projectId) {
      setProjectId(String(projects[0].id))
    }
    if (!open) {
      setProjectId('')
      setTitle('')
      setDescription('')
      setPlannedStartDate('')
      setError('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projects])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await tasksApi.createTask(projectId, {
        title,
        description: description || null,
        planned_start_date: plannedStartDate,
      })
      onCreated()
    } catch (err) {
      setError(errorMessage(err, 'Impossible de créer la tâche.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle tâche">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Banner variant="error">{error}</Banner>}
        <Field label="Projet">
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Titre">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Description">
          <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Date de démarrage prévue">
          <Input
            type="date"
            required
            value={plannedStartDate}
            onChange={(e) => setPlannedStartDate(e.target.value)}
          />
        </Field>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={loading || !projectId}>
            {loading ? 'Création…' : 'Créer la tâche'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
