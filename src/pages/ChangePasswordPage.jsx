import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as authApi from '../api/auth'
import { Button, Field, Input, Banner } from '../components/ui'

export default function ChangePasswordPage() {
  const { clearMustChangePassword, mustChangePassword } = useAuth()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmation,
      })
      clearMustChangePassword()
      navigate('/projects', { replace: true })
    } catch (err) {
      const errors = err.response?.data?.errors
      const message = errors
        ? Object.values(errors).flat().join(' ')
        : err.response?.data?.message || 'Une erreur est survenue.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-xl font-semibold text-bone">Nouveau mot de passe</p>
          <p className="mt-1.5 text-sm text-fog">
            {mustChangePassword
              ? 'Vous devez définir un mot de passe personnel avant de continuer.'
              : 'Mettez à jour votre mot de passe.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-ink-line bg-ink-soft p-6"
        >
          <div className="flex flex-col gap-4">
            {error && <Banner variant="error">{error}</Banner>}

            <Field label="Mot de passe actuel">
              <Input
                type="password"
                required
                autoFocus
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </Field>

            <Field label="Nouveau mot de passe (8 caractères min.)">
              <Input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </Field>

            <Field label="Confirmer le nouveau mot de passe">
              <Input
                type="password"
                required
                minLength={8}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </Field>

            <Button type="submit" disabled={loading} className="mt-2 w-full">
              {loading ? 'Mise à jour…' : 'Valider'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
