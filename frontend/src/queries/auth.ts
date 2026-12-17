import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { onScopeDispose, ref, watch } from 'vue';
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

export const AVATAR_PROCESSING_TIMEOUT_MS = 30_000;

export interface UseMeQueryOptions {
  pollAvatarProcessing?: boolean;
  processingTimeoutMs?: number;
}

export function useMeQuery(options: UseMeQueryOptions = {}) {
  const authStore = useAuthStore();
  const pollAvatarProcessing = options.pollAvatarProcessing ?? true;
  const processingTimeoutMs =
    options.processingTimeoutMs ?? AVATAR_PROCESSING_TIMEOUT_MS;
  const processingTimedOut = ref(false);
  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

  const query = useQuery(() => {
    const timedOut = processingTimedOut.value;
    return {
      queryKey: authKeys.me,
      queryFn: () => authApi.me(),
      enabled: authStore.isAuthenticated(),
      // Mientras la Lambda procesa el avatar, refresca el usuario hasta READY
      // o hasta que venza el tiempo máximo de espera.
      refetchInterval: (currentQuery) => {
        if (!pollAvatarProcessing || timedOut) return false;
        return currentQuery.state.data?.avatarStatus === 'PROCESSING'
          ? 2000
          : false;
      },
    };
  });

  function clearProcessingTimer() {
    if (timeoutHandle !== null) {
      clearTimeout(timeoutHandle);
      timeoutHandle = null;
    }
  }

  function startProcessingTimer() {
    clearProcessingTimer();
    processingTimedOut.value = false;
    if (!pollAvatarProcessing) return;
    if (query.data.value?.avatarStatus !== 'PROCESSING') return;

    timeoutHandle = setTimeout(() => {
      timeoutHandle = null;
      processingTimedOut.value = true;
    }, processingTimeoutMs);
  }

  watch(
    [() => query.data.value?.avatarStatus, () => query.data.value?.updatedAt],
    () => {
      startProcessingTimer();
    },
    { immediate: true },
  );

  onScopeDispose(clearProcessingTimer);

  return {
    ...query,
    avatarProcessingTimedOut: processingTimedOut,
  };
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
