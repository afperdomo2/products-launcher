import axios from 'axios';
import { useToast } from '@/composables/useToast';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const toast = useToast();

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      const currentPath =
        window.location.pathname +
        window.location.search +
        window.location.hash;
      const isAuthPage = ['/login', '/register', '/setup'].some((path) =>
        window.location.pathname.startsWith(path),
      );
      if (!isAuthPage) {
        window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
      }
      return Promise.reject(error);
    }

    if (error.response?.status === 400) {
      const messages = error.response?.data?.message;
      if (Array.isArray(messages)) {
        const formattedMessage = messages.join('. ');
        toast.error(formattedMessage);
      } else if (messages) {
        toast.error(messages);
      }
    }

    if (error.response?.status === 403) {
      const message = error.response?.data?.message;
      const formatted = Array.isArray(message) ? message.join('. ') : message;
      toast.error(formatted || 'No tienes permisos para realizar esta acción');
    }

    if (error.response?.status === 404) {
      const message = error.response?.data?.message;
      toast.error(message || 'Recurso no encontrado');
    }

    if (error.response?.status === 500) {
      toast.error('Error interno del servidor');
    }

    return Promise.reject(error);
  },
);

export default api;
