import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

/** Gắn token vào request */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('quadra_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Xử lý response: trả về data trực tiếp, lỗi -> throw message */
api.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      error.message ||
      'Có lỗi xảy ra, vui lòng thử lại';

    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('quadra_token');
      localStorage.removeItem('quadra_user');
      window.dispatchEvent(new Event('quadra:unauthorized'));
    }
    return Promise.reject(new Error(message));
  }
);

export default api;
