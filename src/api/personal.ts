import { get, post, put, del } from '@/utils/https'

export function getPersonalInfo() { return get('/api/personal/info') }
export function updatePersonalInfo(data: any) { return put('/api/personal/info', data) }
export function changePassword(data: { oldPassword: string; newPassword: string; confirmPassword: string }) {
  return post('/api/personal/change-password', data)
}
export function getNotifications() { return get('/api/personal/notifications') }
export function markAllNotificationsRead() { return put('/api/personal/notifications/read-all') }
export function getDevices() { return get('/api/personal/devices') }
export function removeDevice(id: number) { return del(`/api/personal/devices/${id}`) }
