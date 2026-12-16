import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/stores/auth';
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
    onSuccess: (res) => {
      authStore.setToken(res.token);
      queryClient.setQueryData(authKeys.me, res.user);
    },
  });
}

export function useRegisterMutation() {
  const authStore = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, email, password }: RegisterVariables) =>
      authApi.register(name, email, password),
    onSuccess: (res) => {
      authStore.setToken(res.token);
      queryClient.setQueryData(authKeys.me, res.user);
    },
  });
}

export function useSetupMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, email, password }: SetupVariables) =>
      authApi.setup(name, email, password),
    onSuccess: () => {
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
