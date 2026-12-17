import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';

export const Token = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    if (!request.sessionToken) {
      throw new InternalServerErrorException(
        'Session token not found in request (SessionAuthGuard called?)',
      );
    }
    return request.sessionToken;
  },
);
