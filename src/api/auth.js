import client from './client'

export function login(email, password) {
  return client.post('/login', { email, password }).then((res) => res.data)
}

export function logout() {
  return client.post('/logout').then((res) => res.data)
}

export function changePassword(payload) {
  return client.post('/change-password', payload).then((res) => res.data)
}

export function me() {
  return client.get('/me').then((res) => res.data)
}

export function githubRedirectUrl() {
  return client.get('/auth/github/redirect').then((res) => res.data)
}
