import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { of, throwError } from 'rxjs';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { SessionAuthGuard } from './session-auth.guard';

const createContext = (request: any) => {
  const handler = () => undefined;
  const cls = class {};
  return {
    context: {
      getHandler: () => handler,
      getClass: () => cls,
      switchToHttp: () => ({ getRequest: () => request }),
    } as any,
    handler,
    cls,
  };
};

describe('SessionAuthGuard', () => {
  let guard: SessionAuthGuard;
  let reflectorMock: { getAllAndOverride: jest.Mock };
  let clientMock: { send: jest.Mock };

  beforeEach(() => {
    reflectorMock = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    clientMock = { send: jest.fn() };
    guard = new SessionAuthGuard(reflectorMock as any, clientMock as any);
  });

  it('permite rutas públicas sin consultar auth-ms', async () => {
    reflectorMock.getAllAndOverride.mockReturnValue(true);
    const { context, handler, cls } = createContext({ headers: {} });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(reflectorMock.getAllAndOverride).toHaveBeenCalledWith(
      IS_PUBLIC_KEY,
      [handler, cls],
    );
    expect(clientMock.send).not.toHaveBeenCalled();
  });

  it('lanza Unauthorized si no hay cookie de sesión', async () => {
    const { context } = createContext({ headers: {} });

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(guard.canActivate(context)).rejects.toThrow(
      'Session not found',
    );
    expect(clientMock.send).not.toHaveBeenCalled();
  });

  it('valida la sesión contra auth-ms y adjunta usuario y token a la request', async () => {
    const request: any = { headers: { cookie: 'session=token-123' } };
    const user = { id: 'user-1', role: 'CUSTOMER' };
    clientMock.send.mockReturnValue(of({ user }));
    const { context } = createContext(request);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(clientMock.send).toHaveBeenCalledWith(
      'auth.verify.user',
      'token-123',
    );
    expect(request.user).toEqual(user);
    expect(request.sessionToken).toBe('token-123');
  });

  it.each([
    ['statusCode', { statusCode: 401 }],
    ['response.statusCode', { response: { statusCode: 401 } }],
    ['status', { status: 401 }],
  ])(
    'lanza Unauthorized Invalid session ante error 401 (%s)',
    async (_l, error) => {
      const { context } = createContext({
        headers: { cookie: 'session=token-123' },
      });
      clientMock.send.mockReturnValue(throwError(() => error));

      await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      await expect(guard.canActivate(context)).rejects.toThrow(
        'Invalid session',
      );
    },
  );

  it('lanza ServiceUnavailable si auth-ms no está disponible o responde otro error', async () => {
    const { context } = createContext({
      headers: { cookie: 'session=token-123' },
    });
    clientMock.send.mockReturnValue(throwError(() => new Error('NATS down')));

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    await expect(guard.canActivate(context)).rejects.toThrow(
      'Authentication service unavailable',
    );
  });
});
