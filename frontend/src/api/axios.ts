import axios from 'axios';
import { useToast } from '@/composables/useToast';

const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';
const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

function readCookie(name: string): string | undefined {
  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  if (!cookie) return undefined;
  return decodeURIComponent(cookie.split('=').slice(1).join('='));
}

api.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      config.headers[CSRF_HEADER_NAME] = csrfToken;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const toast = useToast();

    if (error.response?.status === 401) {
      // Limpieza de tokens de versiones anteriores basadas en localStorage
      localStorage.removeItem('token');
      const currentPath =
        window.location.pathname +
        window.location.search +
        window.location.hash;
      const isAuthPage = ['/login', '/register', '/setup'].some((path) =>
        window.location.pathname.startsWith(path),
      );
      const skipAuthRedirect = (error.config as any)?.skipAuthRedirect === true;
      if (!isAuthPage && !skipAuthRedirect) {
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
      toast.error(
        (Array.isArray(message) ? message.join('. ') : message) ||
          'No tienes permisos para realizar esta acción',
      );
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
