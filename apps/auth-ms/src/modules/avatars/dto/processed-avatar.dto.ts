import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class ProcessedAvatarDto {
  @IsUUID('7')
  @IsNotEmpty()
  readonly avatarId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  readonly avatarKey: string;
}
