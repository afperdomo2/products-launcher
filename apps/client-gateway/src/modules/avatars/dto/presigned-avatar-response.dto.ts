import { ApiProperty } from '@nestjs/swagger';

export class PresignedAvatarResponseDto {
  @ApiProperty({
    description: 'ID del avatar (UUID v7) para confirmar la subida',
    example: '0190f1a0-7b2c-7d3e-8f4a-123456789abd',
  })
  avatarId: string;

  @ApiProperty({
    description: 'Key del objeto en S3',
    example:
      'users/0190f1a0-7b2c-7d3e-8f4a-123456789abc/img-0190f1a0-7b2c-7d3e-8f4a-123456789abd-original.png',
  })
  fileKey: string;

  @ApiProperty({
    description: 'URL prefirmada para hacer PUT directo a S3',
    example:
      'https://bucket.s3.us-east-2.amazonaws.com/users/...?X-Amz-Signature=...',
  })
  uploadUrl: string;
}
