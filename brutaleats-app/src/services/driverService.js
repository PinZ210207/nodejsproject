import { request } from '@/services/api'

export const listDrivers = (params) => request('/drivers', { params })
export const getDriver = (id) => request(`/drivers/${id}`)
export const createDriver = (data) => request('/drivers', { method: 'POST', data })
export const updateDriver = (id, data) => request(`/drivers/${id}`, { method: 'PATCH', data })
export const deleteDriver = (id) => request(`/drivers/${id}`, { method: 'DELETE' })
