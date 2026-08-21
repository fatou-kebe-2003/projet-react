export function unwrapList(payload, keys = []) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key]
  }
  return []
}

export function unwrapOne(payload, keys = []) {
  if (payload?.data && !Array.isArray(payload.data)) return payload.data
  for (const key of keys) {
    if (payload?.[key]) return payload[key]
  }
  return payload
}

export function userName(user) {
  return user?.name ?? user?.nom ?? user?.full_name ?? user?.username ?? 'Utilisateur'
}

export function roleOf(user) {
  return String(user?.role ?? '').toLowerCase().replace(/[- ]/g, '_')
}

export function numericId(value) {
  if (value === '' || value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export function errorMessage(error, fallback = 'Une erreur est survenue.') {
  const data = error?.response?.data
  if (data?.errors) {
    const messages = Object.values(data.errors).flat().filter(Boolean)
    if (messages.length) return messages.join(' ')
  }
  return data?.message || fallback
}
