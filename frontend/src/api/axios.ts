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
      window.location.href = '/login';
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
