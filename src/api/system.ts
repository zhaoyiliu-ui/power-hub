import { get, post, put, del } from '@/utils/https'

export function getUserList() { return get('/api/system/users') }
export function createUser(data: any) { return post('/api/system/users', data) }
export function updateUser(id: number, data: any) { return put(`/api/system/users/${id}`, data) }
export function deleteUser(id: number) { return del(`/api/system/users/${id}`) }
export function getRoleList() { return get('/api/system/roles') }
export function createRole(data: any) { return post('/api/system/roles', data) }
export function updateRole(id: number, data: any) { return put(`/api/system/roles/${id}`, data) }
export function deleteRole(id: number) { return del(`/api/system/roles/${id}`) }
export function getPermissions() { return get('/api/system/permissions') }
export function getSystemConfig() { return get('/api/system/config') }
export function saveSystemConfig(data: any) { return put('/api/system/config', data) }
