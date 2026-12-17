import { randomBytes } from 'crypto';
import { Request, Response } from 'express';

import { envs } from 'src/config';

export const CSRF_COOKIE_NAME = 'csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const baseCookieOptions = {
  secure: envs.cookieSecure,
  sameSite: 'lax' as const,
  path: '/',
};

export function getCookie(request: Request, name: string): string | undefined {
  const header = request.headers?.cookie;
  if (!header) return undefined;

  for (const part of header.split(';')) {
    const separatorIndex = part.indexOf('=');
    if (separatorIndex === -1) continue;
    const key = part.slice(0, separatorIndex).trim();
    if (key !== name) continue;
    const value = part.slice(separatorIndex + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return undefined;
}

export function getSessionToken(request: Request): string | undefined {
  return getCookie(request, envs.sessionCookieName);
}

export function setSessionCookies(response: Response, sessionToken: string) {
  response.cookie(envs.sessionCookieName, sessionToken, {
    ...baseCookieOptions,
    httpOnly: true,
    maxAge: envs.sessionCookieMaxAgeMs,
  });
  response.cookie(CSRF_COOKIE_NAME, randomBytes(24).toString('base64url'), {
    ...baseCookieOptions,
    httpOnly: false,
    maxAge: envs.sessionCookieMaxAgeMs,
  });
}

export function clearSessionCookies(response: Response) {
  response.clearCookie(envs.sessionCookieName, {
    ...baseCookieOptions,
    httpOnly: true,
  });
  response.clearCookie(CSRF_COOKIE_NAME, {
    ...baseCookieOptions,
    httpOnly: false,
  });
}
