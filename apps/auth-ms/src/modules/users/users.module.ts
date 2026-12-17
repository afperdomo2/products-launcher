import { Module } from '@nestjs/common';
import { AvatarsModule } from '../avatars/avatars.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService],
  imports: [AvatarsModule],
})
export class UsersModule {}
