import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { favoritesApi } from '@/api/favorites';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth';
import { useFavoritesStore } from '@/stores/favorites';

const all = ['favorites'] as const;

export const favoriteKeys = {
  all,
  lists: () => [...all, 'list'] as const,
  list: (page: number, limit: number) =>
    [...all, 'list', { page, limit }] as const,
  ids: [...all, 'ids'] as const,
};

export function useFavoriteIdsQuery(enabled?: MaybeRefOrGetter<boolean>) {
  const authStore = useAuthStore();

  return useQuery(() => ({
    queryKey: favoriteKeys.ids,
    queryFn: () => favoritesApi.ids(),
    enabled:
      authStore.isAuthenticated() &&
      (enabled === undefined || toValue(enabled)),
  }));
}

export function useFavoritesQuery(
  page: MaybeRefOrGetter<number>,
  limit = 10,
  enabled?: MaybeRefOrGetter<boolean>,
) {
  const authStore = useAuthStore();

  return useQuery(() => {
    const currentPage = toValue(page);
    return {
      queryKey: favoriteKeys.list(currentPage, limit),
      queryFn: () => favoritesApi.list(currentPage, limit),
      placeholderData: keepPreviousData,
      enabled:
        authStore.isAuthenticated() &&
        (enabled === undefined || toValue(enabled)),
    };
  });
}

// Estado híbrido de favoritos: invitado en localStorage, autenticado en DB.
export function useFavoriteIds(enabled?: MaybeRefOrGetter<boolean>) {
  const authStore = useAuthStore();
  const favoritesStore = useFavoritesStore();
  const toast = useToast();

  const { data: serverIds } = useFavoriteIdsQuery(enabled);
  const { mutateAsync: addFavorite } = useAddFavoriteMutation();
  const { mutateAsync: removeFavorite } = useRemoveFavoriteMutation();

  const ids = computed<string[]>(() =>
    authStore.isAuthenticated()
      ? (serverIds.value ?? [])
      : favoritesStore.productIds,
  );

  const favoriteSet = computed(() => new Set(ids.value));

  function isFavorite(productId: string) {
    return favoriteSet.value.has(productId);
  }

  async function toggleFavorite(productId: string) {
    if (!authStore.isAuthenticated()) {
      favoritesStore.toggle(productId);
      return;
    }

    try {
      if (favoriteSet.value.has(productId)) {
        await removeFavorite(productId);
      } else {
        await addFavorite(productId);
      }
    } catch {
      toast.error('No se pudo actualizar el favorito');
    }
  }

  return {
    ids,
    isFavorite,
    toggleFavorite,
  };
}

export function useAddFavoriteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => favoritesApi.add(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: favoriteKeys.all });
    },
  });
}

export function useRemoveFavoriteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => favoritesApi.remove(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: favoriteKeys.all });
    },
  });
}
