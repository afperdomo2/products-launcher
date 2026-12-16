# 0001 — Monorepo pnpm con apps NestJS y SPA Vue

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

El producto tiene cinco servicios NestJS y un frontend Vue que comparten contratos (DTOs, enums,
configuración, cliente NATS) y deben construirse con las mismas versiones de Node y dependencias.

## Decisión

Un único monorepo pnpm con `apps/*`, `libs/*` y `frontend/`. Las dependencias se declaran en el
`package.json` raíz, el lockfile es `pnpm-lock.yaml`, los aliases `@app/*` apuntan a `libs/*/src` y
la raíz concentra scripts y el `Makefile`.

## Consecuencias

- Una sola instalación y un solo lockfile; los scripts se corren siempre desde la raíz.
- Los `package.json` de apps y libs no declaran dependencias: hay que agregarlas en la raíz.
- Los builds de Docker usan la raíz del repo como contexto (no se puede construir desde `apps/<app>`).
- `frontend/package-lock.json` no es el lockfile real; se ignora en favor de `pnpm-lock.yaml`.
