import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useMeQuery } from '@/queries/auth';

// Invitados y clientes pueden comprar; los administradores no.
// Mientras se resuelve el usuario autenticado se oculta la compra para evitar
// mostrar acciones de compra a un ADMIN.
export function useCanPurchase() {
  const authStore = useAuthStore();
  const { data: user } = useMeQuery();

  return computed(() => {
    if (!authStore.isAuthenticated()) return true;
    return user.value?.role === 'CUSTOMER';
  });
}
