import { ArrayNotEmpty, IsArray, IsUUID } from 'class-validator';

export class MergeFavoritesDto {
  @IsUUID('7')
  readonly userId: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('7', { each: true })
  readonly productIds: string[];
}
