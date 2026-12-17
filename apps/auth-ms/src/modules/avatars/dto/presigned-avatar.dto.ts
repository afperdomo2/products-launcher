import {
  IsIn,
  IsNotEmpty,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

import { AVATAR_CONTENT_TYPES } from '../avatar.utils';

export class PresignedAvatarDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly userId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Matches(/\.(jpe?g|png|webp)$/i, {
    message: 'fileName debe tener extensión .jpg, .jpeg, .png o .webp',
  })
  readonly fileName: string;

  @IsIn([...AVATAR_CONTENT_TYPES], {
    message: 'contentType debe ser image/jpeg, image/png o image/webp',
  })
  readonly contentType: string;
}
