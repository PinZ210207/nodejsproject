// TODO: one function for each request of this resource (endpoints 1-5).
import { request } from '@/services/api'

export const listRestaurants = (params) => request('/restaurants', { params })
export const getRestaurant = (id) => request(`/restaurants/${id}`)
export const createRestaurant = (data) => request('/restaurants', { method: 'POST', data })
export const replaceRestaurant = (id, data) => request(`/restaurants/${id}`, { method: 'PUT', data })
export const deleteRestaurant = (id) => request(`/restaurants/${id}`, { method: 'DELETE' })