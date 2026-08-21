import client from './client'
import { unwrapList, unwrapOne } from './normalize'

export function listUsers() {
  return client.get('/users').then((res) => unwrapList(res.data, ['users']))
}

export function createUser(payload) {
  const body = { ...payload }
  if (body.name && !body.nom) body.nom = body.name
  return client.post('/users', body).then((res) => unwrapOne(res.data, ['user']))
}

export function deactivateUser(userId) {
  return client.patch(`/users/${userId}/deactivate`).then((res) => unwrapOne(res.data, ['user']))
}

export function reactivateUser(userId) {
  return client.patch(`/users/${userId}/reactivate`).then((res) => unwrapOne(res.data, ['user']))
}
