# 0008 — Desarrollo híbrido y solo `Dockerfile.prod`

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

Mantener un stack Compose con todas las apps en contenedores duplicaba configuración, frenaba el hot
reload y obligaba a mantener `Dockerfile.dev` por servicio. A la vez, el despliegue futuro en AWS
necesita imágenes reproducibles por componente.

## Decisión

En desarrollo las apps corren nativas en el host (`make dev-<app>`, `pnpm start:dev:<app>`,
`make frontend-dev`) y `docker-compose.dev.yaml` levanta solo infraestructura con estado (NATS y
PostgreSQL con 3 bases). Se eliminaron `Dockerfile.dev` y el compose de producción. Cada app y el
frontend conservan un `Dockerfile.prod` multi-stage, construido siempre desde la raíz del repo.

## Consecuencias

- Desarrollo más rápido y debug directo; el costo es requerir Node/pnpm en el host además de Docker.
- La paridad con producción se valida construyendo `Dockerfile.prod` manualmente; no hay compose de
  producción local.
- Los cambios en cómo se levanta la infra local deben reflejarse en `Makefile`, `scripts/dev.mjs` y
  la documentación.
