# 0012 — Sesiones por cookie HttpOnly en el BFF

- **Estado:** Aceptada
- **Fecha:** 2026-12-17
- **Reemplaza a:** [0003](0003-gateway-bff-y-autenticacion-jwt.md)

## Contexto

El JWT se guardaba en `localStorage`, por lo que un XSS podía robarlo y usarlo durante 2 h (renovable
al recargar). Además no había revocación real: cambiar contraseña, eliminar un usuario o hacer logout
no invalidaba los tokens existentes, y al reiniciar los servidores en desarrollo cualquier fallo
transitorio de `/auth/verify` borraba la sesión del navegador.

## Decisión

`client-gateway` actúa como BFF y gestiona una cookie de sesión `HttpOnly`, `SameSite=Lax` y
`Secure` en producción (configurable con `COOKIE_SECURE`). `auth-ms` guarda sesiones opacas en la
tabla `sessions` de `auth_db`: solo persiste el hash SHA-256 del token, con expiración deslizante de
7 días y máximo absoluto de 30 días (configurables con `SESSION_TTL_DAYS` y `SESSION_MAX_DAYS`).

- `POST /api/auth/login`, `register` y `setup` crean la sesión, setean la cookie y devuelven `{ user }`.
- El frontend ya no lee ni guarda tokens; restaura la sesión con `GET /api/auth/me` y envía el header
  `X-CSRF-Token` en métodos mutantes (double-submit con la cookie `csrf_token`).
- Los guards globales `SessionAuthGuard`, `RolesGuard` y `CsrfGuard` validan sesión/usuario/rol y CSRF
  en cada request; `@Public()` los omite (webhook de PayPal, retorno de pago, login/register/setup).
- `POST /api/auth/logout` revoca la sesión y limpia cookies. Cambiar contraseña revoca las demás
  sesiones del usuario; eliminar un usuario borra sus sesiones por FK en cascada.
- Swagger usa la cookie de sesión del mismo origen y agrega el header CSRF automáticamente en su
  `requestInterceptor`. No se mantiene compatibilidad con `Authorization: Bearer`.

## Consecuencias

- El token de sesión no es accesible desde JavaScript, lo que mitiga el robo por XSS; la protección
  CSRF se apoya en `SameSite=Lax` + double-submit token.
- La sesión sobrevive reinicios de servidores y recargas; `auth-ms` pasa a ser stateful (tabla
  `sessions` en PostgreSQL, sin Redis por ahora).
- Clientes externos que usaban Bearer dejan de funcionar; si se necesitan, habrá que agregar un
  esquema Bearer/token explícito además de la cookie.
- Los usuarios existentes inician sesión una vez más al migrar desde `localStorage`.
