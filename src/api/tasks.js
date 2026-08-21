import client from './client'
import { unwrapList, unwrapOne, numericId } from './normalize'

export function listTasks(projectId) {
  return client.get(`/projects/${projectId}/tasks`).then((res) => unwrapList(res.data, ['tasks']))
}

export function createTask(projectId, payload) {
  return client.post(`/projects/${projectId}/tasks`, payload).then((res) => unwrapOne(res.data, ['task']))
}

export function assignTask(taskId, developerId) {
  return client
    .patch(`/tasks/${taskId}/assign`, { developer_id: numericId(developerId) })
    .then((res) => unwrapOne(res.data, ['task']))
}

export function takeTask(taskId) {
  return client.post(`/tasks/${taskId}/take`).then((res) => unwrapOne(res.data, ['task']))
}

export function startTask(taskId) {
  return client.post(`/tasks/${taskId}/start`).then((res) => unwrapOne(res.data, ['task']))
}

export function completeTask(taskId) {
  return client.patch(`/tasks/${taskId}/complete`).then((res) => unwrapOne(res.data, ['task']))
}

export function createBranch(taskId) {
  return client.post(`/tasks/${taskId}/create-branch`).then((res) => unwrapOne(res.data, ['task']))
}
