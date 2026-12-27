import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

export async function request(path, options = {}) {
  const token = localStorage.getItem('token');

  try {
    const response = await client({
      url: path,
      ...options,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });
    return response.status === 204 ? null : response.data;
  } catch (error) {
    // Expired token: clear it and go back to the login page
    if (error.response?.status === 401 && !path.startsWith('/auth')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.assign('/login');
    }
    const err = new Error(error.response?.data?.error || error.message);
    err.status = error.response?.status;
    throw err;
  }
}
