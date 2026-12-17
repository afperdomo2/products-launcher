import { ForbiddenException } from '@nestjs/common';

import { envs } from 'src/config';
import { InternalApiKeyGuard } from './internal-api-key.guard';

const createContext = (headers: Record<string, any>) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  }) as any;

describe('InternalApiKeyGuard', () => {
  let guard: InternalApiKeyGuard;

  beforeEach(() => {
    guard = new InternalApiKeyGuard();
  });

  it('permite la request con el header X-Internal-Api-Key correcto', () => {
    expect(
      guard.canActivate(
        createContext({ 'x-internal-api-key': envs.internalApiKey }),
      ),
    ).toBe(true);
  });

  it('normaliza el header cuando llega como array', () => {
    expect(
      guard.canActivate(
        createContext({
          'x-internal-api-key': [envs.internalApiKey, 'otro'],
        }),
      ),
    ).toBe(true);
  });

  it('rechaza si falta el header', () => {
    expect(() => guard.canActivate(createContext({}))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(createContext({}))).toThrow(
      'Invalid internal API key',
    );
  });

  it('rechaza si la key tiene distinta longitud', () => {
    expect(() =>
      guard.canActivate(createContext({ 'x-internal-api-key': 'corta' })),
    ).toThrow('Invalid internal API key');
  });

  it('rechaza si la key tiene la misma longitud pero es incorrecta', () => {
    const wrong = 'x'.repeat(envs.internalApiKey.length);
    expect(() =>
      guard.canActivate(createContext({ 'x-internal-api-key': wrong })),
    ).toThrow('Invalid internal API key');
  });
});
