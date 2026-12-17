import { ForbiddenException } from '@nestjs/common';

import { Role } from '@app/common';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

const createContext = (request: any) =>
  ({
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  }) as any;

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflectorMock: { getAllAndOverride: jest.Mock };
  let isPublic: boolean;
  let requiredRoles: Role[] | undefined;

  beforeEach(() => {
    isPublic = false;
    requiredRoles = undefined;
    reflectorMock = {
      getAllAndOverride: jest.fn((key: string) =>
        key === IS_PUBLIC_KEY ? isPublic : requiredRoles,
      ),
    };
    guard = new RolesGuard(reflectorMock as any);
  });

  it('permite rutas públicas', () => {
    isPublic = true;
    requiredRoles = [Role.ADMIN];

    expect(guard.canActivate(createContext({}))).toBe(true);
  });

  it('permite si no hay roles requeridos', () => {
    requiredRoles = undefined;

    expect(guard.canActivate(createContext({}))).toBe(true);
  });

  it('permite si la lista de roles requeridos está vacía', () => {
    requiredRoles = [];

    expect(guard.canActivate(createContext({}))).toBe(true);
  });

  it('permite si el rol del usuario está entre los requeridos', () => {
    requiredRoles = [Role.ADMIN, Role.CUSTOMER];

    expect(
      guard.canActivate(createContext({ user: { role: Role.CUSTOMER } })),
    ).toBe(true);
  });

  it('rechaza si no hay usuario en la request', () => {
    requiredRoles = [Role.ADMIN];

    expect(() => guard.canActivate(createContext({}))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(createContext({}))).toThrow(
      'No tienes permisos para realizar esta acción',
    );
  });

  it('rechaza si el usuario no tiene un rol permitido', () => {
    requiredRoles = [Role.ADMIN];

    expect(() =>
      guard.canActivate(createContext({ user: { role: Role.CUSTOMER } })),
    ).toThrow('No tienes permisos para realizar esta acción');
    expect(reflectorMock.getAllAndOverride).toHaveBeenCalledWith(
      ROLES_KEY,
      expect.any(Array),
    );
  });
});
