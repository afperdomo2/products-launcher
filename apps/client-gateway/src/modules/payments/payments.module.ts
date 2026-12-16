import { Module } from '@nestjs/common';

import { NatsModule } from 'src/modules/transports/nats.module';
import { PaymentsController } from './payments.controller';

@Module({
  controllers: [PaymentsController],
  providers: [],
  imports: [NatsModule],
})
export class PaymentsModule {}
