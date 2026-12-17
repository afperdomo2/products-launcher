import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

import {
  CreateFavoriteDto,
  FavoritePaginationDto,
  FavoriteUserDto,
  MergeFavoritesDto,
  RemoveFavoriteDto,
} from './dto';
import { FavoritesService } from './favorites.service';

@Controller()
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @MessagePattern('favorites.findAll')
  findAll(@Payload() pagination: FavoritePaginationDto) {
    return this.favoritesService.findAll(pagination);
  }

  @MessagePattern('favorites.ids')
  findIds(@Payload() { userId }: FavoriteUserDto) {
    return this.favoritesService.findIds(userId);
  }

  @MessagePattern('favorites.add')
  add(@Payload() createFavorite: CreateFavoriteDto) {
    return this.favoritesService.add(createFavorite);
  }

  @MessagePattern('favorites.remove')
  remove(@Payload() { userId, productId }: RemoveFavoriteDto) {
    return this.favoritesService.remove(userId, productId);
  }

  @MessagePattern('favorites.merge')
  merge(@Payload() { userId, productIds }: MergeFavoritesDto) {
    return this.favoritesService.merge(userId, productIds);
  }
}
