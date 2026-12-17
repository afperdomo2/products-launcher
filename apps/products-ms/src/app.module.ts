import { Module } from '@nestjs/common';
import { FavoritesModule } from './favorites/favorites.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [ProductsModule, FavoritesModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
