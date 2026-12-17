import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { usersApi } from '@/api/users';
import type { CreateUserDto, UpdateUserDto } from '@/types';

export const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (page: number, limit: number) =>
    [...userKeys.lists(), { page, limit }] as const,
};

export function useUsersQuery(
  page: MaybeRefOrGetter<number>,
  limit = 10,
  enabled?: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const currentPage = toValue(page);
    return {
      queryKey: userKeys.list(currentPage, limit),
      queryFn: () => usersApi.list(currentPage, limit),
      placeholderData: keepPreviousData,
      enabled: enabled === undefined || toValue(enabled),
    };
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateUserDto) => usersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export interface UpdateUserVariables {
  id: string;
  data: UpdateUserDto;
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: UpdateUserVariables) =>
      usersApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
