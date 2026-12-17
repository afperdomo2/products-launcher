import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { AvatarsModule } from './modules/avatars/avatars.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [AuthModule, UsersModule, AvatarsModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
