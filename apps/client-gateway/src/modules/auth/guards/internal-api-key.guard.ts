import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

import { Request } from 'express';
import { envs } from 'src/config';

@Injectable()
export class InternalApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers['x-internal-api-key'];
    const provided = Array.isArray(header) ? header[0] : header;

    if (!provided) {
      throw new ForbiddenException('Invalid internal API key');
    }

    const providedBuffer = Buffer.from(provided);
    const expectedBuffer = Buffer.from(envs.internalApiKey);

    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      throw new ForbiddenException('Invalid internal API key');
    }

    return true;
  }
}
