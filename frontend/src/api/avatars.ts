import axios from 'axios';
import api from './axios';
import type { ConfirmAvatarDto, PresignedAvatarResponse, User } from '@/types';

export type UploadProgressHandler = (percent: number) => void;

export const avatarsApi = {
  presign(
    fileName: string,
    contentType: string,
  ): Promise<PresignedAvatarResponse> {
    return api
      .post('/users/me/avatar/presigned', { fileName, contentType })
      .then((r) => r.data);
  },

  confirm(dto: ConfirmAvatarDto): Promise<User> {
    return api.post('/users/me/avatar/confirm', dto).then((r) => r.data);
  },

  refresh(): Promise<User> {
    return api.post('/users/me/avatar/refresh').then((r) => r.data);
  },

  uploadToS3(
    uploadUrl: string,
    file: File,
    onProgress?: UploadProgressHandler,
  ): Promise<void> {
    // Llamada directa a S3 con el axios base: sin baseURL /api, sin cookies
    // del backend ni header CSRF. La URL ya viene firmada para este archivo.
    return axios
      .put(uploadUrl, file, {
        headers: {
          'Content-Type': file.type,
        },
        withCredentials: false,
        onUploadProgress: (event) => {
          if (!onProgress) return;
          const total = event.total ?? file.size;
          if (total > 0) {
            onProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
          }
        },
      })
      .then(() => undefined);
  },
};
