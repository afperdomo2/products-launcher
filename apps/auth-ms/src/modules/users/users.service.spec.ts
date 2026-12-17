import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';

import { Role } from '@app/common';
import { envs } from 'src/config';
import { UsersService } from './users.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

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

const buildUser = (overrides: Record<string, any> = {}) => ({
  id: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
  name: 'Ana Pérez',
  email: 'ana@example.com',
  password: 'hashed-password',
  role: Role.CUSTOMER,
  avatarKey: null,
  avatarStatus: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  ...overrides,
});

const toResponse = (user: Record<string, any>) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  avatarUrl: user.avatarKey ? `${envs.awsS3PublicUrl}/${user.avatarKey}` : null,
  avatarStatus: user.avatarStatus ?? null,
});

describe('UsersService', () => {
  let service: UsersService;
  let userMock: Record<string, jest.Mock>;
  let avatarsServiceMock: { removeUserObjects: jest.Mock };

  const user = buildUser();

  beforeEach(() => {
    jest.clearAllMocks();
    avatarsServiceMock = {
      removeUserObjects: jest.fn().mockResolvedValue(undefined),
    };
    service = new UsersService(avatarsServiceMock as any);
    userMock = {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    };
    Object.defineProperty(service, 'user', {
      value: userMock,
      configurable: true,
    });
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
  });

  describe('create', () => {
    it('crea el usuario con contraseña hasheada y rol CUSTOMER por defecto', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockResolvedValue(user);

      const result = await service.create({
        name: 'Ana Pérez',
        email: 'ana@example.com',
        password: 'secret123',
      } as any);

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
      expect(result).toEqual(toResponse(user));
      expect(result).not.toHaveProperty('password');
    });

    it('respeta el rol explícito enviado', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockResolvedValue(buildUser({ role: Role.ADMIN }));

      await service.create({
        name: 'Admin',
        email: 'admin@example.com',
        password: 'secret123',
        role: Role.ADMIN,
      } as any);

      expect(userMock.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ role: Role.ADMIN }),
      });
    });

    it('rechaza si el correo ya existe', async () => {
      userMock.findUnique.mockResolvedValue(user);

      await expectRpcError(
        service.create({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'secret123',
        } as any),
        HttpStatus.BAD_REQUEST,
        'User already exists',
      );
      expect(userMock.create).not.toHaveBeenCalled();
    });

    it('mapea P2002 a BAD_REQUEST User already exists', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockRejectedValue({ code: 'P2002' });

      await expectRpcError(
        service.create({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'secret123',
        } as any),
        HttpStatus.BAD_REQUEST,
        'User already exists',
      );
    });

    it('envuelve errores inesperados en BAD_REQUEST', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockRejectedValue(new Error('boom'));

      await expectRpcError(
        service.create({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'secret123',
        } as any),
        HttpStatus.BAD_REQUEST,
        'boom',
      );
    });
  });

  describe('findAll', () => {
    it('pagina los usuarios y devuelve las respuestas sanitizadas', async () => {
      userMock.count.mockResolvedValue(15);
      userMock.findMany.mockResolvedValue([user]);

      const result = await service.findAll({ page: 2, limit: 10 } as any);

      expect(userMock.count).toHaveBeenCalledWith();
      expect(userMock.findMany).toHaveBeenCalledWith({
        take: 10,
        skip: 10,
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual({
        meta: { page: 2, totalRows: 15, totalPages: 2 },
        data: [toResponse(user)],
      });
    });
  });

  describe('findOne', () => {
    it('devuelve el usuario sanitizado con avatarUrl y avatarStatus', async () => {
      const withAvatar = buildUser({
        avatarKey: 'users/user-1/img-123-avatar.webp',
        avatarStatus: 'READY',
      });
      userMock.findUnique.mockResolvedValue(withAvatar);

      const result = await service.findOne(withAvatar.id);

      expect(userMock.findUnique).toHaveBeenCalledWith({
        where: { id: withAvatar.id },
      });
      expect(result.avatarUrl).toBe(
        `${envs.awsS3PublicUrl}/users/user-1/img-123-avatar.webp`,
      );
      expect(result.avatarStatus).toBe('READY');
      expect(result).not.toHaveProperty('password');
    });

    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.findOne('user-id'),
        HttpStatus.NOT_FOUND,
        'User #user-id not found',
      );
    });
  });

  describe('update', () => {
    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.update(user.id, { name: 'Nuevo' } as any),
        HttpStatus.NOT_FOUND,
        `User #${user.id} not found`,
      );
    });

    it('actualiza solo los campos enviados', async () => {
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockResolvedValue(buildUser({ name: 'Nuevo' }));

      const result = await service.update(user.id, { name: 'Nuevo' } as any);

      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { name: 'Nuevo' },
      });
      expect(result).toEqual(toResponse(buildUser({ name: 'Nuevo' })));
    });

    it('rechaza degradar al último administrador', async () => {
      userMock.findUnique.mockResolvedValue(buildUser({ role: Role.ADMIN }));
      userMock.count.mockResolvedValue(1);

      await expectRpcError(
        service.update(user.id, { role: Role.CUSTOMER } as any),
        HttpStatus.BAD_REQUEST,
        'No puedes quitar el rol al último administrador',
      );
      expect(userMock.update).not.toHaveBeenCalled();
    });

    it('permite degradar a un ADMIN si queda otro administrador', async () => {
      userMock.findUnique.mockResolvedValue(buildUser({ role: Role.ADMIN }));
      userMock.count.mockResolvedValue(2);
      userMock.update.mockResolvedValue(buildUser({ role: Role.CUSTOMER }));

      const result = await service.update(user.id, {
        role: Role.CUSTOMER,
      } as any);

      expect(userMock.count).toHaveBeenCalledWith({
        where: { role: Role.ADMIN },
      });
      expect(userMock.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { role: Role.CUSTOMER },
      });
      expect(result.role).toBe(Role.CUSTOMER);
    });

    it('no verifica cantidad de admins si el rol no cambia', async () => {
      userMock.findUnique.mockResolvedValue(buildUser({ role: Role.CUSTOMER }));
      userMock.update.mockResolvedValue(user);

      await service.update(user.id, { role: Role.CUSTOMER } as any);

      expect(userMock.count).not.toHaveBeenCalled();
      expect(userMock.update).toHaveBeenCalled();
    });

    it('mapea P2002 a BAD_REQUEST User already exists', async () => {
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockRejectedValue({ code: 'P2002' });

      await expectRpcError(
        service.update(user.id, { email: 'ocupado@example.com' } as any),
        HttpStatus.BAD_REQUEST,
        'User already exists',
      );
    });

    it('envuelve errores inesperados en BAD_REQUEST', async () => {
      userMock.findUnique.mockResolvedValue(user);
      userMock.update.mockRejectedValue(new Error('boom'));

      await expectRpcError(
        service.update(user.id, { name: 'Nuevo' } as any),
        HttpStatus.BAD_REQUEST,
        'boom',
      );
    });
  });

  describe('remove', () => {
    it('lanza NOT_FOUND si el usuario no existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      await expectRpcError(
        service.remove('user-id'),
        HttpStatus.NOT_FOUND,
        'User #user-id not found',
      );
    });

    it('impide que un usuario se elimine a sí mismo', async () => {
      userMock.findUnique.mockResolvedValue(user);

      await expectRpcError(
        service.remove(user.id, user.id),
        HttpStatus.BAD_REQUEST,
        'No puedes eliminar tu propia cuenta',
      );
      expect(userMock.delete).not.toHaveBeenCalled();
    });

    it('impide eliminar al último administrador', async () => {
      userMock.findUnique.mockResolvedValue(buildUser({ role: Role.ADMIN }));
      userMock.count.mockResolvedValue(1);

      await expectRpcError(
        service.remove(user.id, 'other-admin'),
        HttpStatus.BAD_REQUEST,
        'No puedes eliminar al último administrador',
      );
      expect(userMock.delete).not.toHaveBeenCalled();
    });

    it('elimina a un ADMIN si queda otro y limpia sus objetos de avatar', async () => {
      const admin = buildUser({ role: Role.ADMIN });
      userMock.findUnique.mockResolvedValue(admin);
      userMock.count.mockResolvedValue(2);
      userMock.delete.mockResolvedValue(admin);

      const result = await service.remove(admin.id, 'other-admin');

      expect(userMock.count).toHaveBeenCalledWith({
        where: { role: Role.ADMIN },
      });
      expect(userMock.delete).toHaveBeenCalledWith({
        where: { id: admin.id },
      });
      expect(avatarsServiceMock.removeUserObjects).toHaveBeenCalledWith(
        admin.id,
      );
      expect(result).toEqual(toResponse(admin));
    });

    it('elimina a un CUSTOMER sin consultar cantidad de admins', async () => {
      userMock.findUnique.mockResolvedValue(user);
      userMock.delete.mockResolvedValue(user);

      await service.remove(user.id, 'admin-1');

      expect(userMock.count).not.toHaveBeenCalled();
      expect(userMock.delete).toHaveBeenCalledWith({
        where: { id: user.id },
      });
      expect(avatarsServiceMock.removeUserObjects).toHaveBeenCalledWith(
        user.id,
      );
    });
  });
});
