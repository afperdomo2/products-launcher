import { IsUUID } from 'class-validator';

export class CreateFavoriteDto {
  @IsUUID('7')
  readonly userId: string;

  @IsUUID('7')
  readonly productId: string;
}

export class RemoveFavoriteDto {
  @IsUUID('7')
  readonly userId: string;

  @IsUUID('7')
  readonly productId: string;
}
