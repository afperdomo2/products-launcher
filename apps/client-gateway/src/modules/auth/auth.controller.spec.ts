import { RpcException } from '@nestjs/microservices';
import { of, throwError } from 'rxjs';

import { envs } from 'src/config';
import { AuthController } from './auth.controller';
import { CSRF_COOKIE_NAME } from './cookies.util';

describe('AuthController (gateway)', () => {
  let controller: AuthController;
  let clientMock: { send: jest.Mock };
  let responseMock: { cookie: jest.Mock; clearCookie: jest.Mock };

  const registerDto = {
    name: 'Ana',
    email: 'ana@example.com',
    password: 'secret123',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    clientMock = { send: jest.fn() };
    responseMock = { cookie: jest.fn(), clearCookie: jest.fn() };
    controller = new AuthController(clientMock as any);
  });

  it('registerUser envía authRegister, setea cookies y devuelve solo el usuario', async () => {
    clientMock.send.mockReturnValue(
      of({ user: { id: 'user-1' }, sessionToken: 'session-token' }),
    );

    const result = await controller.registerUser(
      registerDto as any,
      responseMock as any,
    );

    expect(clientMock.send).toHaveBeenCalledWith('authRegister', registerDto);
    expect(result).toEqual({ user: { id: 'user-1' } });
    expect(responseMock.cookie).toHaveBeenCalledTimes(2);
    expect(responseMock.cookie).toHaveBeenNthCalledWith(
      1,
      envs.sessionCookieName,
      'session-token',
      expect.objectContaining({
        httpOnly: true,
        maxAge: envs.sessionCookieMaxAgeMs,
      }),
    );
    expect(responseMock.cookie).toHaveBeenNthCalledWith(
      2,
      CSRF_COOKIE_NAME,
      expect.any(String),
      expect.objectContaining({ httpOnly: false }),
    );
  });

  it('registerUser propaga errores como RpcException sin setear cookies', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 400, message: 'User already exists' })),
    );

    await expect(
      controller.registerUser(registerDto as any, responseMock as any),
    ).rejects.toBeInstanceOf(RpcException);
    expect(responseMock.cookie).not.toHaveBeenCalled();
  });

  it('loginUser envía auth.login.user, setea cookies y devuelve el usuario', async () => {
    const loginDto = { email: 'ana@example.com', password: 'secret123' };
    clientMock.send.mockReturnValue(
      of({ user: { id: 'user-1' }, sessionToken: 'session-token' }),
    );

    const result = await controller.loginUser(
      loginDto as any,
      responseMock as any,
    );

    expect(clientMock.send).toHaveBeenCalledWith('auth.login.user', loginDto);
    expect(result).toEqual({ user: { id: 'user-1' } });
    expect(responseMock.cookie).toHaveBeenCalledTimes(2);
  });

  it('loginUser propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 401, message: 'Invalid credentials' })),
    );

    await expect(
      controller.loginUser(
        { email: 'ana@example.com', password: 'bad' } as any,
        responseMock as any,
      ),
    ).rejects.toBeInstanceOf(RpcException);
    expect(responseMock.cookie).not.toHaveBeenCalled();
  });

  it('hasSystemUser consulta auth.hasSystemUser', async () => {
    clientMock.send.mockReturnValue(of(true));

    await expect(controller.hasSystemUser()).resolves.toBe(true);
    expect(clientMock.send).toHaveBeenCalledWith('auth.hasSystemUser', {});
  });

  it('hasSystemUser propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 503, message: 'unavailable' })),
    );

    await expect(controller.hasSystemUser()).rejects.toBeInstanceOf(
      RpcException,
    );
  });

  it('setupUser rechaza si ya existe un administrador', async () => {
    clientMock.send.mockReturnValueOnce(of(true));

    await expect(
      controller.setupUser(registerDto as any, responseMock as any),
    ).rejects.toBeInstanceOf(RpcException);
    expect(clientMock.send).toHaveBeenCalledTimes(1);
    expect(clientMock.send).toHaveBeenCalledWith('auth.hasSystemUser', {});
    expect(responseMock.cookie).not.toHaveBeenCalled();
  });

  it('setupUser crea el administrador y setea cookies si no existe ninguno', async () => {
    clientMock.send
      .mockReturnValueOnce(of(false))
      .mockReturnValueOnce(
        of({ user: { id: 'admin-1' }, sessionToken: 'session-token' }),
      );

    const result = await controller.setupUser(
      registerDto as any,
      responseMock as any,
    );

    expect(result).toEqual({ user: { id: 'admin-1' } });
    expect(clientMock.send).toHaveBeenNthCalledWith(
      1,
      'auth.hasSystemUser',
      {},
    );
    expect(clientMock.send).toHaveBeenNthCalledWith(
      2,
      'auth.setup',
      registerDto,
    );
    expect(responseMock.cookie).toHaveBeenCalledTimes(2);
  });

  it('logout revoca la sesión y limpia las cookies', async () => {
    clientMock.send.mockReturnValue(of({ message: 'ok' }));

    await expect(
      controller.logout('token-123', responseMock as any),
    ).resolves.toBeUndefined();
    expect(clientMock.send).toHaveBeenCalledWith('auth.logout', 'token-123');
    expect(responseMock.clearCookie).toHaveBeenCalledTimes(2);
  });

  it('logout limpia las cookies aunque falle la revocación en auth-ms', async () => {
    clientMock.send.mockReturnValue(throwError(() => new Error('NATS down')));

    await expect(
      controller.logout('token-123', responseMock as any),
    ).resolves.toBeUndefined();
    expect(responseMock.clearCookie).toHaveBeenCalledTimes(2);
  });

  it('me consulta users.findOne con el id del usuario autenticado', async () => {
    clientMock.send.mockReturnValue(of({ id: 'user-1', name: 'Ana' }));

    await expect(controller.me({ id: 'user-1' } as any)).resolves.toEqual({
      id: 'user-1',
      name: 'Ana',
    });
    expect(clientMock.send).toHaveBeenCalledWith('users.findOne', {
      id: 'user-1',
    });
  });

  it('me propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 404, message: 'not found' })),
    );

    await expect(controller.me({ id: 'user-1' } as any)).rejects.toBeInstanceOf(
      RpcException,
    );
  });

  it('updateProfile envía auth.updateProfile con el id del usuario autenticado', async () => {
    const dto = { name: 'Nuevo', email: 'nuevo@example.com' };
    clientMock.send.mockReturnValue(of({ id: 'user-1', ...dto }));

    const result = await controller.updateProfile(
      { id: 'user-1' } as any,
      dto as any,
    );

    expect(result).toEqual({ id: 'user-1', ...dto });
    expect(clientMock.send).toHaveBeenCalledWith('auth.updateProfile', {
      id: 'user-1',
      ...dto,
    });
  });

  it('updateProfile propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 400, message: 'email exists' })),
    );

    await expect(
      controller.updateProfile({ id: 'user-1' } as any, {} as any),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('changePassword envía auth.changePassword con id y token de sesión', async () => {
    const dto = { currentPassword: 'actual123', newPassword: 'nueva1234' };
    clientMock.send.mockReturnValue(of({ message: 'ok' }));

    const result = await controller.changePassword(
      { id: 'user-1' } as any,
      'session-token',
      dto as any,
    );

    expect(result).toEqual({ message: 'ok' });
    expect(clientMock.send).toHaveBeenCalledWith('auth.changePassword', {
      id: 'user-1',
      currentPassword: 'actual123',
      newPassword: 'nueva1234',
      sessionToken: 'session-token',
    });
  });

  it('changePassword propaga errores como RpcException', async () => {
    clientMock.send.mockReturnValue(
      throwError(() => ({ statusCode: 400, message: 'wrong password' })),
    );

    await expect(
      controller.changePassword({ id: 'user-1' } as any, 'session-token', {
        currentPassword: 'a',
        newPassword: 'b',
      } as any),
    ).rejects.toBeInstanceOf(RpcException);
  });
});
