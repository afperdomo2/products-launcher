import { ForbiddenException } from '@nestjs/common';

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from '../cookies.util';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { CsrfGuard } from './csrf.guard';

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

describe('CsrfGuard', () => {
  let guard: CsrfGuard;
  let reflectorMock: { getAllAndOverride: jest.Mock };

  beforeEach(() => {
    reflectorMock = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    guard = new CsrfGuard(reflectorMock as any);
  });

  it('permite rutas públicas sin validar CSRF', () => {
    reflectorMock.getAllAndOverride.mockReturnValue(true);
    const { context, handler, cls } = createContext({
      method: 'POST',
      headers: {},
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(reflectorMock.getAllAndOverride).toHaveBeenCalledWith(
      IS_PUBLIC_KEY,
      [handler, cls],
    );
  });

  it.each(['GET', 'HEAD', 'OPTIONS', 'get'])(
    'permite el método seguro %s sin token CSRF',
    (method) => {
      const { context } = createContext({ method, headers: {} });
      expect(guard.canActivate(context)).toBe(true);
    },
  );

  it('permite métodos no seguros si la cookie y el header CSRF coinciden', () => {
    const { context } = createContext({
      method: 'POST',
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=token-csrf`,
        [CSRF_HEADER_NAME]: 'token-csrf',
      },
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('normaliza el header CSRF cuando llega como array', () => {
    const { context } = createContext({
      method: 'PATCH',
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=token-csrf`,
        [CSRF_HEADER_NAME]: ['token-csrf', 'otro'],
      },
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rechaza si falta la cookie CSRF', () => {
    const { context } = createContext({
      method: 'POST',
      headers: { [CSRF_HEADER_NAME]: 'token-csrf' },
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    expect(() => guard.canActivate(context)).toThrow('Invalid CSRF token');
  });

  it('rechaza si falta el header CSRF', () => {
    const { context } = createContext({
      method: 'POST',
      headers: { cookie: `${CSRF_COOKIE_NAME}=token-csrf` },
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('rechaza si la cookie y el header CSRF no coinciden', () => {
    const { context } = createContext({
      method: 'POST',
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=token-csrf`,
        [CSRF_HEADER_NAME]: 'otro-token',
      },
    });

    expect(() => guard.canActivate(context)).toThrow('Invalid CSRF token');
  });
});
