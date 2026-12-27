import { request } from "@/services/api";

export const placeOrder = (data) =>
  request("/orders", { method: "POST", data });
export const listOrders = (params) => request("/orders", { params });
export const getOrder = (id) => request(`/orders/${id}`);
export const hideOrder = (id) => request(`/orders/${id}/hide`, { method: "PATCH" });
export const cancelOrder = (id, data) =>
  request(`/orders/${id}/cancel`, { method: "PATCH", data });
export const updateOrderStatus = (id, status) =>
  request(`/orders/${id}/status`, { method: "PATCH", data: { status } });
export const assignDriver = (id, driver) =>
  request(`/orders/${id}/driver`, { method: "PATCH", data: { driver } });
export const deleteOrder = (id) =>
  request(`/orders/${id}`, { method: "DELETE" });
