import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

import { Role } from '@app/common';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  LoginUserDto,
  RegisterUserDto,
  UpdateProfileDto,
} from './dto';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('authRegister')
  registerUser(@Payload() registerUser: RegisterUserDto) {
    return this.authService.registerUser(registerUser);
  }

  @MessagePattern('auth.setup')
  setupUser(@Payload() registerUser: RegisterUserDto) {
    return this.authService.registerUser(registerUser, Role.ADMIN);
  }

  @MessagePattern('auth.hasSystemUser')
  hasSystemUser() {
    return this.authService.hasSystemUser();
  }

  @MessagePattern('auth.login.user')
  loginUser(@Payload() loginUser: LoginUserDto) {
    return this.authService.loginUser(loginUser);
  }

  @MessagePattern('auth.verify.user')
  async verifyUser(@Payload() sessionToken: string) {
    return this.authService.verifySession(sessionToken);
  }

  @MessagePattern('auth.logout')
  async logout(@Payload() sessionToken: string) {
    return this.authService.revokeSession(sessionToken);
  }

  @MessagePattern('auth.updateProfile')
  updateProfile(@Payload() updateProfile: UpdateProfileDto) {
    const { id, ...data } = updateProfile;
    return this.authService.updateProfile(id, data);
  }

  @MessagePattern('auth.changePassword')
  changePassword(@Payload() changePassword: ChangePasswordDto) {
    const { id, ...data } = changePassword;
    return this.authService.changePassword(id, data);
  }
}
