import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Button, Card, StatusBadge, Banner } from './ui'
import * as tasksApi from '../api/tasks'
import * as authApi from '../api/auth'
import { errorMessage, numericId, userName } from '../api/normalize'

function formatDate(value) {
  if (!value) return null
  return new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
}

export default function TaskCard({ task, project, developers, onChanged }) {
  const { user, isLeadDev, isDeveloper, isManager } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [assignTo, setAssignTo] = useState('')

  const isProjectLeadDev = numericId(project.lead_dev_id) === numericId(user?.id)
  const isMine = numericId(task.assigned_to) === numericId(user?.id)
  const canManualAssign = isLeadDev && isProjectLeadDev && task.status === 'unassigned'
  const canTake = isDeveloper && task.status === 'unassigned'
  const canStart = isDeveloper && isMine && task.status === 'assigned'
  const canComplete = isDeveloper && isMine && ['assigned', 'in_progress'].includes(task.status)
  const canBranch = isDeveloper && isMine && project.github_repo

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

  async function handleConnectGithub() {
    setError('')
    try {
      const { url } = await authApi.githubRedirectUrl()
      window.location.href = url
    } catch {
      setError('Impossible de démarrer la connexion GitHub.')
    }
  }

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-bone">{task.title}</p>
          {task.description && (
            <p className="mt-1 line-clamp-2 text-sm text-fog">{task.description}</p>
          )}
        </div>
        <StatusBadge status={task.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-fog">
        {task.planned_start_date && (
          <span>démarrage prévu · {formatDate(task.planned_start_date)}</span>
        )}
        {task.assignee && <span>→ {userName(task.assignee)}</span>}
        {task.github_branch && <span className="text-violet">⎇ {task.github_branch}</span>}
      </div>

      {error && (
        <div className="mt-3">
          <Banner variant="error">{error}</Banner>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canManualAssign && (
          <>
            <select
              value={assignTo}
              onChange={(e) => setAssignTo(e.target.value)}
              className="rounded-md border border-ink-line bg-ink px-2 py-1.5 text-xs text-bone focus:border-amber focus:outline-none"
            >
              <option value="">Assigner à…</option>
              {developers.map((d) => (
                <option key={d.id} value={d.id}>
                  {userName(d)}
                </option>
              ))}
            </select>
            <Button
              variant="subtle"
              disabled={!assignTo || loading}
              onClick={() => run(() => tasksApi.assignTask(task.id, numericId(assignTo)))}
            >
              Assigner
            </Button>
          </>
        )}

        {canTake && (
          <Button
            variant="subtle"
            disabled={loading}
            onClick={() => run(() => tasksApi.takeTask(task.id))}
          >
            Prendre la tâche
          </Button>
        )}

        {canStart && (
          <Button
            variant="subtle"
            disabled={loading}
            onClick={() => run(() => tasksApi.startTask(task.id))}
          >
            Démarrer
          </Button>
        )}

        {canBranch && !task.github_branch && (
          <Button
            variant="subtle"
            disabled={loading}
            onClick={() => {
              if (!user?.github_username) {
                handleConnectGithub()
              } else {
                run(() => tasksApi.createBranch(task.id))
              }
            }}
          >
            {user?.github_username ? 'Créer la branche' : 'Connecter GitHub'}
          </Button>
        )}

        {canComplete && (
          <Button
            disabled={loading}
            onClick={() => run(() => tasksApi.completeTask(task.id))}
          >
            Marquer terminée
          </Button>
        )}

        {!canManualAssign && !canTake && !canStart && !canComplete && !canBranch && !isManager && (
          <span className="text-xs text-fog">Aucune action disponible.</span>
        )}
      </div>
    </Card>
  )
}
