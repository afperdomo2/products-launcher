import { of, throwError } from 'rxjs';

import { envs } from 'src/config';
import { AuthService } from './auth.service';

describe('AuthService (PayPal)', () => {
  let service: AuthService;
  let httpServiceMock: { post: jest.Mock };
  let loggerMock: { log: jest.Mock; error: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    httpServiceMock = { post: jest.fn() };
    service = new AuthService(httpServiceMock as any);
    loggerMock = { log: jest.fn(), error: jest.fn() };
    (service as any).logger = loggerMock;
  });

  it('obtiene el access token de PayPal con client credentials', async () => {
    httpServiceMock.post.mockReturnValue(
      of({ data: { access_token: 'token-abc' } }),
    );

    const token = await service.generateAccessToken();

    expect(httpServiceMock.post).toHaveBeenCalledWith(
      `${envs.paypal.baseUrl}/v1/oauth2/token`,
      'grant_type=client_credentials',
      {
        auth: {
          username: envs.paypal.clientId,
          password: envs.paypal.secret,
        },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      },
    );
    expect(token).toBe('token-abc');
    expect(loggerMock.log).toHaveBeenCalledWith(
      'Token de PayPal obtenido exitosamente.',
    );
  });

  it('lanza un error genérico si falla la petición a PayPal', async () => {
    httpServiceMock.post.mockReturnValue(
      throwError(() => new Error('network error')),
    );

    await expect(service.generateAccessToken()).rejects.toThrow(
      'Error al obtener el token de PayPal',
    );
    expect(loggerMock.error).toHaveBeenCalledWith(
      'Error al obtener el token de PayPal:',
      'network error',
    );
  });
});
