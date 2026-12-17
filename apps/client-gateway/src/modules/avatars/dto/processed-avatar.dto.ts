import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ProcessedAvatarDto {
  @ApiProperty({
    description: 'Key del WebP generado por la Lambda',
    example:
      'users/0190f1a0-7b2c-7d3e-8f4a-123456789abc/img-0190f1a0-7b2c-7d3e-8f4a-123456789abd-avatar.webp',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  readonly avatarKey: string;
}
