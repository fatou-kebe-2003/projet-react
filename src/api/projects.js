import client from './client'
import { unwrapList, unwrapOne, numericId } from './normalize'

export function listProjects() {
  return client.get('/projects').then((res) => unwrapList(res.data, ['projects']))
}

export function createProject(payload) {
  return client.post('/projects', payload).then((res) => unwrapOne(res.data, ['project']))
}

export function assignLeadDev(projectId, leadDevId) {
  const id = numericId(leadDevId)
  return client
    .patch(`/projects/${projectId}/assign-lead-dev`, { lead_dev_id: id })
    .then((res) => unwrapOne(res.data, ['project']))
}

export function syncMembers(projectId, memberIds) {
  const ids = [...new Set((Array.isArray(memberIds) ? memberIds : []).map(numericId).filter((id) => id !== null))]
  return client
    .patch(`/projects/${projectId}/members`, { member_ids: ids })
    .then((res) => unwrapOne(res.data, ['project']))
}
