import { get, post, put, del } from '@/utils/https'

export function getCardList() { return get('/api/cards/list') }
export function createCard(data: any) { return post('/api/cards', data) }
export function updateCard(id: number, data: any) { return put(`/api/cards/${id}`, data) }
export function deleteCard(id: number) { return del(`/api/cards/${id}`) }
export function rechargeCard(id: number, amount: number) { return post(`/api/cards/${id}/recharge`, { amount }) }
export function getCardConsumption(id: number) { return get(`/api/cards/${id}/consumption`) }
