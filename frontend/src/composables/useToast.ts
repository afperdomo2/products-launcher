import { ref, computed } from 'vue';

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration: number;
}

const toasts = ref<Toast[]>([]);
let nextId = 0;

export function useToast() {
  function addToast(
    message: string,
    type: Toast['type'] = 'info',
    duration = 5000,
  ) {
    const id = nextId++;
    const toast: Toast = { id, message, type, duration };
    toasts.value.push(toast);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }

    return id;
  }

  function removeToast(id: number) {
    const index = toasts.value.findIndex((t) => t.id === id);
    if (index !== -1) {
      toasts.value.splice(index, 1);
    }
  }

  function success(message: string, duration?: number) {
    return addToast(message, 'success', duration);
  }

  function error(message: string, duration?: number) {
    return addToast(message, 'error', duration);
  }

  function warning(message: string, duration?: number) {
    return addToast(message, 'warning', duration);
  }

  function info(message: string, duration?: number) {
    return addToast(message, 'info', duration);
  }

  return {
    toasts: computed(() => toasts.value),
    addToast,
    removeToast,
    success,
    error,
    warning,
    info,
  };
}

interface AxiosErrorResponse {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

interface AxiosError {
  response?: AxiosErrorResponse;
  message?: string;
}

export function formatApiError(error: unknown): string {
  if (!error) return 'Error desconocido';

  const err = error as AxiosError;

  if (err.response?.message) {
    const messages = err.response.message;
    if (Array.isArray(messages)) {
      return messages.join('. ');
    }
    return messages;
  }

  if (err.response?.error) {
    return err.response.error;
  }

  if (err.message) {
    return err.message;
  }

  return 'Error de conexión';
}
