# 0007 — Configuración por entorno: `.env`, defaults locales y `VITE_*` build-time

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

Cada servicio necesita variables distintas y un mismo `.env` raíz no puede dar a la vez el `PORT` o
`DATABASE_URL` de todos. Además, el frontend usa variables de Vite que se resuelven en tiempo de
build.

## Decisión

Cada app valida con Joi su `envs.config.ts` al arrancar y falla rápido si falta una variable; todas
cargan el `.env` raíz con `dotenv/config`. Los valores locales por servicio (`PORT`, `DATABASE_URL`)
se fijan como defaults en los scripts de `package.json`/`Makefile` y se pueden sobreescribir desde la
shell. El frontend lee `frontend/.env`; las variables `VITE_*` (`VITE_API_TARGET`, y antes
`VITE_PAYMENTS_URL`, eliminada por el ADR 0011) se inyectan en build.

## Consecuencias

- Un error de configuración se detecta al inicio con un mensaje explícito (`Config validation error`).
- `PORT` y `NATS_SERVERS` son obligatorios en todos los servicios aunque no escuchen HTTP.
- `.env` nunca va en imágenes (`.dockerignore` bloquea `.env*`); en AWS las variables y secretos se
  inyectan en la task definition.
- Cambiar una `VITE_*` exige reconstruir el frontend; para producción hay que decidir si se compila
  una imagen por entorno o se sirve configuración en runtime.
