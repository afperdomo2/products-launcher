import { IsUUID } from 'class-validator';

import { PaginationDto } from 'src/common/dto/pagination.dto';

export class FavoriteUserDto {
  @IsUUID('7')
  readonly userId: string;
}

export class FavoritePaginationDto extends PaginationDto {
  @IsUUID('7')
  readonly userId: string;
}
