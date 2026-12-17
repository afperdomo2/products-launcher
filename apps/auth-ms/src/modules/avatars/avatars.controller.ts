import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

import { AvatarsService } from './avatars.service';
import {
  ConfirmAvatarDto,
  PresignedAvatarDto,
  ProcessedAvatarDto,
  RefreshAvatarDto,
} from './dto';

@Controller()
export class AvatarsController {
  constructor(private readonly avatarsService: AvatarsService) {}

  @MessagePattern('avatars.presign')
  presignAvatar(@Payload() payload: PresignedAvatarDto) {
    const { userId, fileName, contentType } = payload;
    return this.avatarsService.presignAvatar(userId, { fileName, contentType });
  }

  @MessagePattern('avatars.confirm')
  confirmAvatar(@Payload() payload: ConfirmAvatarDto) {
    const { userId, avatarId, fileKey } = payload;
    return this.avatarsService.confirmAvatar(userId, { avatarId, fileKey });
  }

  @MessagePattern('avatars.processed')
  markAvatarAsProcessed(@Payload() payload: ProcessedAvatarDto) {
    return this.avatarsService.markAvatarAsProcessed(
      payload.avatarId,
      payload.avatarKey,
    );
  }

  @MessagePattern('avatars.refresh')
  refreshAvatar(@Payload() payload: RefreshAvatarDto) {
    return this.avatarsService.reconcileAvatar(payload.userId);
  }
}
