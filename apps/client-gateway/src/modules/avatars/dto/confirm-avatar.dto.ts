import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class ConfirmAvatarDto {
  @ApiProperty({
    description: 'ID del avatar generado en el presigned (UUID v7)',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abd',
  })
  @IsUUID('7')
  @IsNotEmpty()
  readonly avatarId: string;

  @ApiProperty({
    description: 'Key del objeto original devuelta por el presigned',
    example:
      'users/0190f1a0-7b2c-7d3e-8f4a-123456789abc/img-0190f1a0-7b2c-7d3e-8f4a-123456789abd-original.png',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  readonly fileKey: string;
}
