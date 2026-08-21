import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as projectsApi from '../api/projects'
import * as tasksApi from '../api/tasks'
import * as usersApi from '../api/users'
import { Button, EmptyState, Field, Input, Textarea, Select, Modal, Spinner, Banner } from '../components/ui'
import TaskCard from '../components/TaskCard'
import { errorMessage, numericId, roleOf, userName } from '../api/normalize'

const COLUMNS = [
  { key: 'unassigned', label: 'Non assignées' },
  { key: 'assigned', label: 'Assignées' },
  { key: 'in_progress', label: 'En cours' },
  { key: 'done', label: 'Terminées' },
]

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
    lead_dev_id: numericId(project.lead_dev_id ?? project.leadDevId),
    member_ids: memberIds,
  }
}

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const { user, isManager, isLeadDev } = useAuth()
  const [projects, setProjects] = useState(null)
  const [tasks, setTasks] = useState(null)
  const [users, setUsers] = useState([])
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [error, setError] = useState('')

  const project = projects?.find((p) => String(p.id) === String(projectId))

  const leadDev = project?.lead_dev ?? project?.leadDev ?? users.find((u) => numericId(u.id) === numericId(project?.lead_dev_id))

  const projectMembers = Array.isArray(project?.members)
    ? project.members
    : (project?.member_ids || [])
        .map((id) => users.find((u) => numericId(u.id) === numericId(id)))
        .filter(Boolean)

  const isProjectLeadDev = isLeadDev && numericId(project?.lead_dev_id) === numericId(user?.id)

  function refreshTasks() {
    setError('')
    tasksApi
      .listTasks(projectId)
      .then((data) => {
        console.log('Tâches reçues depuis Laravel :', data)
        setTasks(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        console.error('Erreur chargement tâches :', err.response?.data || err)
        setError(errorMessage(err, 'Impossible de charger les tâches.'))
      })
  }

  function refreshProject() {
    return projectsApi.listProjects().then((data) => {
      const normalized = Array.isArray(data) ? data.map(normalizeProject) : []
      console.log('Projets reçus depuis Laravel :', normalized)
      setProjects(normalized)
      return normalized
    })
  }

  useEffect(() => {
    setError('')
    refreshProject().catch((err) => {
      console.error('Erreur chargement projet :', err.response?.data || err)
      setError(errorMessage(err, 'Impossible de charger le projet.'))
    })
    refreshTasks()

    if (isManager) {
      usersApi
        .listUsers()
        .then((data) => {
          console.log('Utilisateurs reçus pour le projet :', data)
          setUsers(Array.isArray(data) ? data : [])
        })
        .catch((err) => console.error('Erreur chargement utilisateurs :', err.response?.data || err))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, isManager])

  const developers = projectMembers.filter((m) => ['developer', 'dev'].includes(roleOf(m)))

  if (!project && !error) return <div className="flex justify-center py-16"><Spinner /></div>
  if (error && !project) return <Banner variant="error">{error}</Banner>

  return (
    <div>
      <Link to="/projects" className="text-xs text-fog hover:text-bone">← tous les projets</Link>

      <div className="mt-3 mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-bone">{project.name}</h1>
          {project.description && <p className="mt-1.5 text-sm text-fog">{project.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-fog">
            <span>lead dev · {leadDev ? userName(leadDev) : '— non assigné'}</span>
            <span>{projectMembers.length} membre(s)</span>
            {project.github_repo && <span className="text-violet">{project.github_repo}</span>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {isManager && <Button variant="ghost" onClick={() => setSettingsOpen(true)}>Réglages</Button>}
          {isProjectLeadDev && <Button onClick={() => setTaskModalOpen(true)}>+ Nouvelle tâche</Button>}
        </div>
      </div>

      {error && <div className="mb-4"><Banner variant="error">{error}</Banner></div>}

      {!tasks && !error && <div className="flex justify-center py-16"><Spinner /></div>}

      {tasks && tasks.length === 0 && (
        <EmptyState
          title="Aucune tâche"
          description={isProjectLeadDev ? 'Créez la première tâche prédéfinie pour ce projet.' : "Le lead dev n'a pas encore créé de tâche."}
          action={isProjectLeadDev && <Button onClick={() => setTaskModalOpen(true)}>+ Nouvelle tâche</Button>}
        />
      )}

      {tasks && tasks.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key)
            return (
              <div key={col.key}>
                <p className="mb-3 font-mono text-xs uppercase tracking-wide text-fog">{col.label} · {colTasks.length}</p>
                <div className="flex flex-col gap-3">
                  {colTasks.map((task) => <TaskCard key={task.id} task={task} project={project} developers={developers} onChanged={refreshTasks} />)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {isProjectLeadDev && <CreateTaskModal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} projectId={projectId} onCreated={() => { setTaskModalOpen(false); refreshTasks() }} />}

      {isManager && (
        <ProjectSettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          project={project}
          users={users}
          onUpdated={async () => {
            await refreshProject()
            if (isManager) {
              const refreshedUsers = await usersApi.listUsers()
              setUsers(refreshedUsers)
            }
          }}
        />
      )}
    </div>
  )
}

function CreateTaskModal({ open, onClose, projectId, onCreated }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [plannedStartDate, setPlannedStartDate] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      await tasksApi.createTask(projectId, { title, description: description || null, planned_start_date: plannedStartDate })
      setTitle(''); setDescription(''); setPlannedStartDate(''); onCreated()
    } catch (err) {
      setError(errorMessage(err, 'Impossible de créer la tâche.'))
    } finally { setLoading(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle tâche">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Banner variant="error">{error}</Banner>}
        <Field label="Titre"><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Description"><Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Field label="Date de démarrage prévue"><Input type="date" required value={plannedStartDate} onChange={(e) => setPlannedStartDate(e.target.value)} /></Field>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={loading}>{loading ? 'Création…' : 'Créer la tâche'}</Button>
        </div>
      </form>
    </Modal>
  )
}

function ProjectSettingsModal({ open, onClose, project, users, onUpdated }) {
  const [leadDevId, setLeadDevId] = useState('')
  const [memberIds, setMemberIds] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLeadDevId(project?.lead_dev_id ?? '')
    const ids = Array.isArray(project?.members) ? project.members.map((m) => numericId(m.id)).filter((id) => id !== null) : (project?.member_ids || []).map(numericId).filter((id) => id !== null)
    setMemberIds(ids)
    setError('')
  }, [project, open])

  const safeUsers = Array.isArray(users) ? users : []
  const leadDevs = safeUsers.filter((u) => roleOf(u) === 'lead_dev')
  const developers = safeUsers.filter((u) => roleOf(u) === 'developer')

  function toggleMember(id) {
    const numeric = numericId(id)
    setMemberIds((prev) => prev.includes(numeric) ? prev.filter((m) => m !== numeric) : [...prev, numeric])
  }

  async function handleSaveLeadDev() {
    setError(''); setLoading(true)
    try { await projectsApi.assignLeadDev(project.id, leadDevId); await onUpdated() }
    catch (err) { setError(errorMessage(err, "Impossible d'assigner le lead dev.")) }
    finally { setLoading(false) }
  }

  async function handleSaveMembers() {
    setError(''); setLoading(true)
    try { await projectsApi.syncMembers(project.id, memberIds); await onUpdated() }
    catch (err) {
      console.error('Erreur synchronisation membres :', err.response?.data || err)
      setError(errorMessage(err, 'Impossible de mettre à jour les membres.'))
    } finally { setLoading(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Réglages · ${project?.name}`}>
      <div className="flex flex-col gap-6">
        {error && <Banner variant="error">{error}</Banner>}
        <Field label="Lead dev">
          <div className="flex gap-2">
            <Select value={leadDevId ?? ''} onChange={(e) => setLeadDevId(numericId(e.target.value) ?? '')}>
              <option value="">— non assigné —</option>
              {leadDevs.map((u) => <option key={u.id} value={u.id}>{userName(u)}</option>)}
            </Select>
            <Button variant="subtle" disabled={loading || !leadDevId} onClick={handleSaveLeadDev}>Assigner</Button>
          </div>
        </Field>
        <Field label="Membres développeurs">
          <div className="flex flex-wrap gap-2">
            {developers.map((u) => (
              <button type="button" key={u.id} onClick={() => toggleMember(u.id)} className={`rounded-full border px-3 py-1 text-xs transition-colors ${memberIds.includes(numericId(u.id)) ? 'border-amber bg-amber-soft text-amber' : 'border-ink-line text-fog hover:text-bone'}`}>
                {userName(u)}
              </button>
            ))}
          </div>
          {developers.length === 0 && <p className="mt-2 text-xs text-fog">Aucun développeur disponible.</p>}
          <div className="mt-3 flex justify-end"><Button variant="subtle" disabled={loading} onClick={handleSaveMembers}>Enregistrer les membres</Button></div>
        </Field>
      </div>
    </Modal>
  )
}
