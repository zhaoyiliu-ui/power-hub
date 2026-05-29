import { get, post, put, del } from '@/utils/https'

export function getOrderList() { return get('/api/orders/list') }
export function getOrderDetail(id: number) { return get(`/api/orders/${id}`) }
export function createOrder(data: any) { return post('/api/orders', data) }
export function updateOrder(id: number, data: any) { return put(`/api/orders/${id}`, data) }
export function deleteOrder(id: number) { return del(`/api/orders/${id}`) }
export function batchDeleteOrders(ids: number[]) { return post('/api/orders/batch-delete', { ids }) }
