import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ClientProxy } from '@nestjs/microservices';

import { firstValueFrom } from 'rxjs';
import { Request } from 'express';
import { Services } from 'src/enums';
import { getSessionToken } from '../cookies.util';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @Inject(Services.NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // Si tiene el decorador @Public, no se requiere autenticación
    if (isPublic) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const sessionToken = getSessionToken(request);
    if (!sessionToken) {
      throw new UnauthorizedException('Session not found');
    }
    try {
      // Valida la sesión contra auth-ms y obtiene el usuario/rol actualizado
      const { user } = await firstValueFrom(
        this.client.send('auth.verify.user', sessionToken),
      );
      // Cargar el usuario y la sesión en la request
      request['user'] = user;
      request['sessionToken'] = sessionToken;
    } catch (error) {
      const statusCode =
        error?.statusCode ?? error?.response?.statusCode ?? error?.status;
      if (statusCode === HttpStatus.UNAUTHORIZED) {
        throw new UnauthorizedException('Invalid session');
      }
      throw new ServiceUnavailableException(
        'Authentication service unavailable',
      );
    }
    return true;
  }
}
