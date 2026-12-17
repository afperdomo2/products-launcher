import { envs } from 'src/config';
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  clearSessionCookies,
  getCookie,
  getSessionToken,
  setSessionCookies,
} from './cookies.util';

describe('cookies.util', () => {
  const requestWithCookie = (cookie?: string) =>
    ({ headers: cookie ? { cookie } : {} }) as any;

  describe('getCookie', () => {
    it('devuelve undefined si no hay header cookie', () => {
      expect(getCookie(requestWithCookie(), 'session')).toBeUndefined();
    });

    it('extrae y decodifica el valor de la cookie indicada', () => {
      const request = requestWithCookie(
        'foo=1; session=abc%20def; csrf_token=xyz',
      );
      expect(getCookie(request, 'session')).toBe('abc def');
      expect(getCookie(request, 'csrf_token')).toBe('xyz');
    });

    it('ignora partes sin "=" y nombres que no coinciden exactamente', () => {
      const request = requestWithCookie('basura; sessions=no; session=ok');
      expect(getCookie(request, 'session')).toBe('ok');
    });

    it('devuelve el valor sin decodificar si el porcentaje es inválido', () => {
      const request = requestWithCookie('session=%E0%A4%A');
      expect(getCookie(request, 'session')).toBe('%E0%A4%A');
    });

    it('devuelve undefined si la cookie no está', () => {
      expect(
        getCookie(requestWithCookie('foo=1; bar=2'), 'session'),
      ).toBeUndefined();
    });
  });

  describe('getSessionToken', () => {
    it('lee la cookie de sesión configurada', () => {
      const request = requestWithCookie(`${envs.sessionCookieName}=token-123`);
      expect(getSessionToken(request)).toBe('token-123');
    });

    it('devuelve undefined si no hay cookie de sesión', () => {
      expect(getSessionToken(requestWithCookie('foo=bar'))).toBeUndefined();
    });
  });

  describe('setSessionCookies', () => {
    it('setea la cookie HttpOnly de sesión y la cookie CSRF legible', () => {
      const response = { cookie: jest.fn(), clearCookie: jest.fn() };

      setSessionCookies(response as any, 'session-token');

      expect(response.cookie).toHaveBeenCalledTimes(2);
      expect(response.cookie).toHaveBeenNthCalledWith(
        1,
        envs.sessionCookieName,
        'session-token',
        {
          secure: envs.cookieSecure,
          sameSite: 'lax',
          path: '/',
          httpOnly: true,
          maxAge: envs.sessionCookieMaxAgeMs,
        },
      );
      expect(response.cookie).toHaveBeenNthCalledWith(
        2,
        CSRF_COOKIE_NAME,
        expect.any(String),
        {
          secure: envs.cookieSecure,
          sameSite: 'lax',
          path: '/',
          httpOnly: false,
          maxAge: envs.sessionCookieMaxAgeMs,
        },
      );
      const csrfValue = response.cookie.mock.calls[1][1];
      expect(csrfValue.length).toBeGreaterThan(20);
    });
  });

  describe('clearSessionCookies', () => {
    it('limpia ambas cookies con las mismas opciones base', () => {
      const response = { cookie: jest.fn(), clearCookie: jest.fn() };

      clearSessionCookies(response as any);

      expect(response.clearCookie).toHaveBeenCalledTimes(2);
      expect(response.clearCookie).toHaveBeenNthCalledWith(
        1,
        envs.sessionCookieName,
        {
          secure: envs.cookieSecure,
          sameSite: 'lax',
          path: '/',
          httpOnly: true,
        },
      );
      expect(response.clearCookie).toHaveBeenNthCalledWith(
        2,
        CSRF_COOKIE_NAME,
        {
          secure: envs.cookieSecure,
          sameSite: 'lax',
          path: '/',
          httpOnly: false,
        },
      );
    });
  });

  it('expone los nombres de cookie y header CSRF esperados', () => {
    expect(CSRF_COOKIE_NAME).toBe('csrf_token');
    expect(CSRF_HEADER_NAME).toBe('x-csrf-token');
  });
});
