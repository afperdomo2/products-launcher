import { Module } from '@nestjs/common';

import { NatsModule } from 'src/modules/transports/nats.module';
import { InternalApiKeyGuard } from '../auth/guards';
import { AvatarsController } from './avatars.controller';
import { InternalAvatarsController } from './internal-avatars.controller';

@Module({
  imports: [NatsModule],
  controllers: [AvatarsController, InternalAvatarsController],
  providers: [InternalApiKeyGuard],
})
export class AvatarsModule {}
