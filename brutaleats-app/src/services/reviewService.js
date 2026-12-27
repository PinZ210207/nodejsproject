import { request } from '@/services/api'

export const canReview = (restaurantId) => request(`/restaurants/${restaurantId}/can-review`)
export const listReviews = (restaurantId) => request(`/restaurants/${restaurantId}/reviews`)
export const createReview = (restaurantId, data) =>
  request(`/restaurants/${restaurantId}/reviews`, { method: 'POST', data })
export const getReview = (id) => request(`/reviews/${id}`)
export const updateReview = (id, data) => request(`/reviews/${id}`, { method: 'PATCH', data })
export const deleteReview = (id) => request(`/reviews/${id}`, { method: 'DELETE' })