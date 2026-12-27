
import { defineStore } from 'pinia';
import { request } from '@/services/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    loading: false,
    error: null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    userRole: (state) => state.user?.role || null,
    isCustomer: (state) => state.user?.role === 'customer',
    isRestaurant: (state) => state.user?.role === 'restaurant',
    isDriver: (state) => state.user?.role === 'driver',
    isAdmin: (state) => state.user?.role === 'admin',
  },

  actions: {
    saveAuth(data) {
      this.user = data.user;
      this.token = data.token;

      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('token', data.token);
    },

    async login(credentials) {
      this.loading = true;
      this.error = null;

      try {
        const result = await request('/auth/login', { method: 'POST', data: credentials });

        this.saveAuth(result.data);

        return result.data;
      } catch (error) {
        this.error = error.message;

        throw error;
      } finally {
        this.loading = false;
      }
    },

    async register(userData) {
      this.loading = true;
      this.error = null;

      try {
        const result = await request('/auth/register', { method: 'POST', data: userData });

        this.saveAuth(result.data);

        return result.data;
      } catch (error) {
        this.error = error.message;

        throw error;
      } finally {
        this.loading = false;
      }
    },

    logout() {
      this.user = null;
      this.token = null;
      this.error = null;

      localStorage.removeItem('user');
      localStorage.removeItem('token');
    },
  },
});
