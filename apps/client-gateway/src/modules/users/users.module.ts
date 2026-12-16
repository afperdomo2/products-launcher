import { Module } from '@nestjs/common';

import { NatsModule } from 'src/modules/transports/nats.module';
import { UsersController } from './users.controller';

@Module({
  controllers: [UsersController],
  providers: [],
  imports: [NatsModule],
})
export class UsersModule {}
