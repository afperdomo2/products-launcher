import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { avatarsApi, type UploadProgressHandler } from '@/api/avatars';
import { authKeys } from '@/queries/auth';
import type { User } from '@/types';

export interface UploadAvatarVariables {
  file: File;
  onProgress?: UploadProgressHandler;
}

export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      file,
      onProgress,
    }: UploadAvatarVariables): Promise<User> => {
      const presigned = await avatarsApi.presign(file.name, file.type);
      await avatarsApi.uploadToS3(presigned.uploadUrl, file, onProgress);
      return avatarsApi.confirm({
        avatarId: presigned.avatarId,
        fileKey: presigned.fileKey,
      });
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useRefreshAvatarMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => avatarsApi.refresh(),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}
