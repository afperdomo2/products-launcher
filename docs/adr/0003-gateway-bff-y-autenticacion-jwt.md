# 0003 — Gateway BFF y autenticación JWT delegada a `auth-ms`

- **Estado:** Reemplazada por 0012
- **Fecha:** 2026-12-16

## Contexto

El frontend necesita una API REST estable y autenticada, mientras los microservicios internos no
deberían exponer HTTP ni implementar cada uno su propia validación de usuarios.

## Decisión

`client-gateway` es la única API REST general (`/api`, Swagger en `/api/docs`). Valida el JWT
llamando por NATS a `auth-ms` (`auth.verify.user`), adjunta `user`/`token` a la request y traduce
`RpcException` a errores HTTP con `RpcCustomExceptionFilter`. `auth-ms` guarda usuarios en PostgreSQL
(Prisma, password con bcrypt, `email` único), emite JWT firmados con `JWT_SECRET` de 2 h y gestiona el
primer usuario del sistema vía `GET /api/auth/has-system-user` y `POST /api/auth/setup`.

## Consecuencias

- Las rutas protegidas pasan por el gateway; `auth-ms` queda detrás de NATS y sin estado de sesión.
- Cambiar `JWT_SECRET` invalida todos los tokens; no hay refresh token (el usuario vuelve a loguearse
  cada 2 h).
- Si `auth-ms` no responde, el gateway rechaza requests protegidas y el frontend asume que falta el
  usuario de sistema y muestra `/setup`.
- `payments-ms` es la excepción: el browser lo llama directo (ver ADR 0006).
