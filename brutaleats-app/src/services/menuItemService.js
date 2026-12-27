import { request } from '@/services/api'

export const listMenuItems = (params) => request('/menu-items', { params })
export const getMenuItem = (id) => request(`/menu-items/${id}`)
export const createMenuItem = (data) => request('/menu-items', { method: 'POST', data })
export const updateMenuItem = (id, data) => request(`/menu-items/${id}`, { method: 'PATCH', data })
export const deleteMenuItem = (id) => request(`/menu-items/${id}`, { method: 'DELETE' })    