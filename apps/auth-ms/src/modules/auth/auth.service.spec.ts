import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';

import { Role } from '@app/common';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

const buildUser = (overrides: Record<string, any> = {}) => ({
  id: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  name: 'Ana Pérez',
  email: 'ana@example.com',
  password: 'hashed-password',
  role: Role.CUSTOMER,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  ...overrides,
});

const expectRpcError = async (
  promise: Promise<unknown>,
  statusCode: number,
  message: string,
) => {
  let error: any;
  try {
    await promise;
  } catch (err) {
    error = err;
  }
  expect(error).toBeInstanceOf(RpcException);
  expect(error.getError()).toEqual({ statusCode, message });
};

describe('AuthService', () => {
  let service: AuthService;
  let userMock: Record<string, jest.Mock>;
  let sessionMock: Record<string, jest.Mock>;

  const user = buildUser();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService();
    userMock = {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    };
    sessionMock = {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    };
    Object.defineProperty(service, 'user', {
      value: userMock,
      configurable: true,
    });
    Object.defineProperty(service, 'session', {
      value: sessionMock,
      configurable: true,
    });
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
  });

  describe('registerUser', () => {
    it('crea el usuario con rol CUSTOMER, devuelve datos sin contraseña y crea una sesión', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockResolvedValue(user);
      sessionMock.create.mockResolvedValue({});

      const result = await service.registerUser({
        name: 'Ana Pérez',
        email: 'ana@example.com',
        password: 'secret123',
      });

      expect(userMock.findUnique).toHaveBeenCalledWith({
        where: { email: 'ana@example.com' },
      });
      expect(bcrypt.hash).toHaveBeenCalledWith('secret123', 10);
      expect(userMock.create).toHaveBeenCalledWith({
        data: {
          email: 'ana@example.com',
          name: 'Ana Pérez',
          password: 'hashed-password',
          role: Role.CUSTOMER,
        },
      });
      expect(result.user).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        avatarUrl: null,
        avatarStatus: null,
      });
      expect(result.user).not.toHaveProperty('password');
      expect(typeof result.sessionToken).toBe('string');
      expect(result.sessionToken.length).toBeGreaterThan(20);
      expect(sessionMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: user.id,
          tokenHash: hashToken(result.sessionToken),
          lastUsedAt: expect.any(Date),
          expiresAt: expect.any(Date),
        }),
      });
    });

    it('permite registrar con un rol explícito (por ejemplo ADMIN desde setup)', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockResolvedValue(buildUser({ role: Role.ADMIN }));
      sessionMock.create.mockResolvedValue({});

      await service.registerUser(
        {
          name: 'Admin',
          email: 'admin@example.com',
          password: 'secret123',
        },
        Role.ADMIN,
      );

      expect(userMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ role: Role.ADMIN }),
      });
    });

    it('rechaza con BAD_REQUEST si el correo ya existe', async () => {
      userMock.findUnique.mockResolvedValue(user);

      await expectRpcError(
        service.registerUser({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'secret123',
        }),
        HttpStatus.BAD_REQUEST,
        'User already exists',
      );
      expect(userMock.create).not.toHaveBeenCalled();
    });

    it('mapea el error P2002 de Prisma a BAD_REQUEST User already exists', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockRejectedValue({ code: 'P2002' });

      await expectRpcError(
        service.registerUser({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'secret123',
        }),
        HttpStatus.BAD_REQUEST,
        'User already exists',
      );
    });

    it('envuelve errores inesperados en RpcException BAD_REQUEST', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockRejectedValue(new Error('boom'));

      await expectRpcError(
        service.registerUser({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'secret123',
        }),
        HttpStatus.BAD_REQUEST,
        'boom',
      );
    });
  });

  describe('loginUser', () => {
    it('rechaza credenciales inválidas cuando el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.loginUser({
          email: 'ana@example.com',
          password: 'secret123',
        }),
        HttpStatus.UNAUTHORIZED,
        'Invalid credentials',
      );
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('rechaza credenciales inválidas cuando la contraseña no coincide', async () => {
      userMock.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expectRpcError(
        service.loginUser({
          email: 'ana@example.com',
          password: 'wrong-password',
        }),
        HttpStatus.UNAUTHORIZED,
        'Invalid credentials',
      );
      expect(sessionMock.create).not.toHaveBeenCalled();
    });

    it('devuelve el usuario sanitizado y crea una sesión al iniciar sesión', async () => {
      userMock.findUnique.mockResolvedValue(user);
      sessionMock.create.mockResolvedValue({});

      const result = await service.loginUser({
        email: 'ana@example.com',
        password: 'secret123',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith(
        'secret123',
        'hashed-password',
      );
      expect(result.user).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        avatarUrl: null,
        avatarStatus: null,
      });
      expect(result.user).not.toHaveProperty('password');
      expect(sessionMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: user.id,
          tokenHash: hashToken(result.sessionToken),
        }),
      });
    });

    it('convierte errores de base de datos en UNAUTHORIZED', async () => {
      userMock.findUnique.mockRejectedValue(new Error('db down'));

      await expectRpcError(
        service.loginUser({
          email: 'ana@example.com',
          password: 'secret123',
        }),
        HttpStatus.UNAUTHORIZED,
        'db down',
      );
    });
  });

  describe('verifySession', () => {
    const day = 24 * 60 * 60 * 1000;

    it('rechaza un token vacío sin consultar la base de datos', async () => {
      await expectRpcError(
        service.verifySession(''),
        HttpStatus.UNAUTHORIZED,
        'Invalid session',
      );
      expect(sessionMock.findUnique).not.toHaveBeenCalled();
    });

    it.each([
      ['inexistente', null],
      [
        'revocada',
        {
          id: 'session-1',
          createdAt: new Date(Date.now() - day),
          expiresAt: new Date(Date.now() + day),
          revokedAt: new Date(),
          user,
        },
      ],
      [
        'expirada',
        {
          id: 'session-1',
          createdAt: new Date(Date.now() - 2 * day),
          expiresAt: new Date(Date.now() - 1000),
          revokedAt: null,
          user,
        },
      ],
    ])('rechaza una sesión %s con UNAUTHORIZED', async (_label, session) => {
      sessionMock.findUnique.mockResolvedValue(session);

      await expectRpcError(
        service.verifySession('token-123'),
        HttpStatus.UNAUTHORIZED,
        'Invalid session',
      );
      expect(sessionMock.findUnique).toHaveBeenCalledWith({
        where: { tokenHash: hashToken('token-123') },
        include: { user: true },
      });
    });

    it('extiende la expiración deslizante y devuelve el usuario actualizado', async () => {
      const session = {
        id: 'session-1',
        createdAt: new Date(Date.now() - day),
        expiresAt: new Date(Date.now() + day),
        revokedAt: null,
        user,
      };
      sessionMock.findUnique.mockResolvedValue(session);
      sessionMock.update.mockResolvedValue({});

      const before = Date.now();
      const result = await service.verifySession('token-123');
      const after = Date.now();

      expect(sessionMock.update).toHaveBeenCalledWith({
        where: { id: 'session-1' },
        data: { lastUsedAt: expect.any(Date), expiresAt: expect.any(Date) },
      });
      const updateArg = sessionMock.update.mock.calls[0][0];
      expect(updateArg.data.lastUsedAt.getTime()).toBeGreaterThanOrEqual(
        before,
      );
      expect(updateArg.data.lastUsedAt.getTime()).toBeLessThanOrEqual(after);
      expect(updateArg.data.expiresAt.getTime()).toBeGreaterThanOrEqual(
        before + 7 * day,
      );
      expect(updateArg.data.expiresAt.getTime()).toBeLessThanOrEqual(
        after + 7 * day,
      );
      expect(result).toEqual({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          avatarUrl: null,
          avatarStatus: null,
        },
      });
    });

    it('respeta el tope absoluto de duración de la sesión', async () => {
      const createdAt = new Date(Date.now() - 29 * day);
      sessionMock.findUnique.mockResolvedValue({
        id: 'session-1',
        createdAt,
        expiresAt: new Date(Date.now() + day),
        revokedAt: null,
        user,
      });
      sessionMock.update.mockResolvedValue({});

      await service.verifySession('token-123');

      const updateArg = sessionMock.update.mock.calls[0][0];
      expect(updateArg.data.expiresAt.getTime()).toBe(
        createdAt.getTime() + 30 * day,
      );
    });

    it('convierte errores inesperados en UNAUTHORIZED Invalid session', async () => {
      sessionMock.findUnique.mockRejectedValue(new Error('db down'));

      await expectRpcError(
        service.verifySession('token-123'),
        HttpStatus.UNAUTHORIZED,
        'Invalid session',
      );
    });
  });

  describe('revokeSession', () => {
    it('devuelve el mensaje sin tocar la base si no hay token', async () => {
      const result = await service.revokeSession('');

      expect(result).toEqual({ message: 'Sesión cerrada correctamente' });
      expect(sessionMock.updateMany).not.toHaveBeenCalled();
    });

    it('revoca la sesión activa correspondiente al token', async () => {
      sessionMock.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.revokeSession('token-123');

      expect(sessionMock.updateMany).toHaveBeenCalledWith({
        where: { tokenHash: hashToken('token-123'), revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(result).toEqual({ message: 'Sesión cerrada correctamente' });
    });
  });

  describe('updateProfile', () => {
    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.updateProfile(user.id, { name: 'Nuevo' }),
        HttpStatus.NOT_FOUND,
        `User #${user.id} not found`,
      );
    });

    it('actualiza nombre y correo cuando el nuevo correo está disponible', async () => {
      userMock.findUnique
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(null);
      userMock.update.mockResolvedValue(
        buildUser({ name: 'Nuevo', email: 'nuevo@example.com' }),
      );

      const result = await service.updateProfile(user.id, {
        name: 'Nuevo',
        email: 'nuevo@example.com',
      });

      expect(userMock.findUnique).toHaveBeenNthCalledWith(2, {
        where: { email: 'nuevo@example.com' },
      });
      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { name: 'Nuevo', email: 'nuevo@example.com' },
      });
      expect(result).toEqual({
        id: user.id,
        name: 'Nuevo',
        email: 'nuevo@example.com',
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        avatarUrl: null,
        avatarStatus: null,
      });
    });

    it('omite el email del update si es el mismo que el actual', async () => {
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockResolvedValue(buildUser({ name: 'Nuevo' }));

      await service.updateProfile(user.id, {
        name: 'Nuevo',
        email: user.email,
      });

      expect(userMock.findUnique).toHaveBeenCalledTimes(1);
      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { name: 'Nuevo' },
      });
    });

    it('rechaza el cambio si el correo ya está registrado', async () => {
      userMock.findUnique
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(buildUser({ id: 'otro-id' }));

      await expectRpcError(
        service.updateProfile(user.id, { email: 'ocupado@example.com' }),
        HttpStatus.BAD_REQUEST,
        'El correo electrónico ya está registrado',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('mapea P2002 a BAD_REQUEST con el mensaje de correo registrado', async () => {
      userMock.findUnique
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(null);
      userMock.update.mockRejectedValue({ code: 'P2002' });

      await expectRpcError(
        service.updateProfile(user.id, { email: 'nuevo@example.com' }),
        HttpStatus.BAD_REQUEST,
        'El correo electrónico ya está registrado',
      );
    });

    it('envuelve errores inesperados del update en BAD_REQUEST', async () => {
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockRejectedValue(new Error('boom'));

      await expectRpcError(
        service.updateProfile(user.id, { name: 'Nuevo' }),
        HttpStatus.BAD_REQUEST,
        'boom',
      );
    });
  });

  describe('changePassword', () => {
    const data = {
      currentPassword: 'actual123',
      newPassword: 'nueva1234',
    };

    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.changePassword(user.id, data),
        HttpStatus.NOT_FOUND,
        `User #${user.id} not found`,
      );
    });

    it('rechaza si la contraseña actual es incorrecta', async () => {
      userMock.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false);

      await expectRpcError(
        service.changePassword(user.id, data),
        HttpStatus.BAD_REQUEST,
        'La contraseña actual es incorrecta',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('rechaza si la nueva contraseña es igual a la actual', async () => {
      userMock.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(true);

      await expectRpcError(
        service.changePassword(user.id, data),
        HttpStatus.BAD_REQUEST,
        'La nueva contraseña debe ser diferente a la actual',
      );
      expect(bcrypt.hash).not.toHaveBeenCalled();
    });

    it('actualiza la contraseña y revoca las demás sesiones activas', async () => {
      userMock.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hashed');
      userMock.update.mockResolvedValue({});
      sessionMock.updateMany.mockResolvedValue({ count: 2 });

      const result = await service.changePassword(user.id, {
        ...data,
        sessionToken: 'current-token',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('nueva1234', 10);
      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { password: 'new-hashed' },
      });
      expect(sessionMock.updateMany).toHaveBeenCalledWith({
        where: {
          userId: user.id,
          revokedAt: null,
          tokenHash: { not: hashToken('current-token') },
        },
        data: { revokedAt: expect.any(Date) },
      });
      expect(result).toEqual({
        message: 'Contraseña actualizada correctamente',
      });
    });

    it('revoca todas las sesiones activas si no se envía el token actual', async () => {
      userMock.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
      userMock.update.mockResolvedValue({});
      sessionMock.updateMany.mockResolvedValue({ count: 1 });

      await service.changePassword(user.id, data);

      const where = sessionMock.updateMany.mock.calls[0][0].where;
      expect(where).toEqual({ userId: user.id, revokedAt: null });
      expect(where).not.toHaveProperty('tokenHash');
    });
  });

  describe('hasSystemUser', () => {
    it('devuelve true si existe al menos un ADMIN', async () => {
      userMock.count.mockResolvedValue(1);

      await expect(service.hasSystemUser()).resolves.toBe(true);
      expect(userMock.count).toHaveBeenCalledWith({
        where: { role: Role.ADMIN },
      });
    });

    it('devuelve false si no existe ningún ADMIN', async () => {
      userMock.count.mockResolvedValue(0);

      await expect(service.hasSystemUser()).resolves.toBe(false);
    });
  });
});
