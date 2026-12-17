import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { authApi } from '@/api/auth';
import { favoritesApi } from '@/api/favorites';
import { useAuthStore } from '@/stores/auth';
import { useFavoritesStore } from '@/stores/favorites';
import { favoriteKeys } from '@/queries/favorites';
import type { ChangePasswordDto, UpdateProfileDto } from '@/types';

export const authKeys = {
  me: ['auth', 'me'] as const,
  systemUser: ['auth', 'has-system-user'] as const,
};

export interface LoginVariables {
  email: string;
  password: string;
}

export interface RegisterVariables {
  name: string;
  email: string;
  password: string;
}

export type SetupVariables = RegisterVariables;

export function useMeQuery() {
  const authStore = useAuthStore();

  return useQuery(() => ({
    queryKey: authKeys.me,
    queryFn: () => authApi.me(),
    enabled: authStore.isAuthenticated(),
  }));
}

export function useLoginMutation() {
  const authStore = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ email, password }: LoginVariables) =>
      authApi.login(email, password),
    onSuccess: async (res) => {
      authStore.setAuthenticated(true);
      queryClient.setQueryData(authKeys.me, res.user);
      if (res.user.role === 'CUSTOMER') {
        await syncGuestFavorites(queryClient);
      }
    },
  });
}

export function useRegisterMutation() {
  const authStore = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, email, password }: RegisterVariables) =>
      authApi.register(name, email, password),
    onSuccess: async (res) => {
      authStore.setAuthenticated(true);
      queryClient.setQueryData(authKeys.me, res.user);
      if (res.user.role === 'CUSTOMER') {
        await syncGuestFavorites(queryClient);
      }
    },
  });
}

// Fusiona los favoritos guardados como invitado con los de la cuenta recién
// autenticada. Si la llamada falla, se conservan los locales para reintentar.
async function syncGuestFavorites(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  const favoritesStore = useFavoritesStore();
  if (favoritesStore.productIds.length === 0) return;

  try {
    const merged = await favoritesApi.merge(favoritesStore.productIds);
    queryClient.setQueryData(favoriteKeys.ids, merged);
    favoritesStore.clear();
    queryClient.invalidateQueries({ queryKey: favoriteKeys.lists() });
  } catch {
    // se mantienen los favoritos locales
  }
}

export function useSetupMutation() {
  const authStore = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, email, password }: SetupVariables) =>
      authApi.setup(name, email, password),
    onSuccess: (res) => {
      authStore.setAuthenticated(true);
      queryClient.setQueryData(authKeys.me, res.user);
      queryClient.setQueryData(authKeys.systemUser, true);
    },
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateProfileDto) => authApi.updateProfile(data),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (data: ChangePasswordDto) => authApi.changePassword(data),
  });
}
