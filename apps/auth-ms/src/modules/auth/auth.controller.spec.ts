import { Role } from '@app/common';
import { AuthController } from './auth.controller';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: Record<string, jest.Mock>;

  beforeEach(() => {
    authService = {
      registerUser: jest.fn(),
      hasSystemUser: jest.fn(),
      loginUser: jest.fn(),
      verifySession: jest.fn(),
      revokeSession: jest.fn(),
      updateProfile: jest.fn(),
      changePassword: jest.fn(),
    };
    controller = new AuthController(authService as any);
  });

  it('registerUser delega en authService.registerUser', () => {
    const dto = {
      name: 'Ana',
      email: 'ana@example.com',
      password: 'secret123',
    };
    authService.registerUser.mockReturnValue('result');

    expect(controller.registerUser(dto)).toBe('result');
    expect(authService.registerUser).toHaveBeenCalledWith(dto);
  });

  it('setupUser registra al usuario con rol ADMIN', () => {
    const dto = {
      name: 'Admin',
      email: 'admin@example.com',
      password: 'secret123',
    };
    authService.registerUser.mockReturnValue('admin-result');

    expect(controller.setupUser(dto)).toBe('admin-result');
    expect(authService.registerUser).toHaveBeenCalledWith(dto, Role.ADMIN);
  });

  it('hasSystemUser delega en authService.hasSystemUser', () => {
    authService.hasSystemUser.mockReturnValue(true);

    expect(controller.hasSystemUser()).toBe(true);
  });

  it('loginUser delega en authService.loginUser', () => {
    const dto = { email: 'ana@example.com', password: 'secret123' };
    authService.loginUser.mockReturnValue('login-result');

    expect(controller.loginUser(dto)).toBe('login-result');
    expect(authService.loginUser).toHaveBeenCalledWith(dto);
  });

  it('verifyUser valida la sesión recibida como string', async () => {
    authService.verifySession.mockResolvedValue({ user: { id: 'user-1' } });

    await expect(controller.verifyUser('token-123')).resolves.toEqual({
      user: { id: 'user-1' },
    });
    expect(authService.verifySession).toHaveBeenCalledWith('token-123');
  });

  it('logout revoca la sesión recibida como string', async () => {
    authService.revokeSession.mockResolvedValue({ message: 'ok' });

    await expect(controller.logout('token-123')).resolves.toEqual({
      message: 'ok',
    });
    expect(authService.revokeSession).toHaveBeenCalledWith('token-123');
  });

  it('updateProfile extrae el id y delega el resto de los datos', () => {
    authService.updateProfile.mockReturnValue('updated');

    expect(
      controller.updateProfile({
        id: 'user-1',
        name: 'Nuevo',
        email: 'nuevo@example.com',
      }),
    ).toBe('updated');
    expect(authService.updateProfile).toHaveBeenCalledWith('user-1', {
      name: 'Nuevo',
      email: 'nuevo@example.com',
    });
  });

  it('changePassword extrae el id y delega el resto de los datos', () => {
    authService.changePassword.mockReturnValue('changed');

    expect(
      controller.changePassword({
        id: 'user-1',
        sessionToken: 'token-123',
        currentPassword: 'actual123',
        newPassword: 'nueva1234',
      }),
    ).toBe('changed');
    expect(authService.changePassword).toHaveBeenCalledWith('user-1', {
      sessionToken: 'token-123',
      currentPassword: 'actual123',
      newPassword: 'nueva1234',
    });
  });
});
