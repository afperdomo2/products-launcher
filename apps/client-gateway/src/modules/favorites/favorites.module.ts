import { Module } from '@nestjs/common';

import { NatsModule } from 'src/modules/transports/nats.module';
import { FavoritesController } from './favorites.controller';

@Module({
  controllers: [FavoritesController],
  providers: [],
  imports: [NatsModule],
})
export class FavoritesModule {}
