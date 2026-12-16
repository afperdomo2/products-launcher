# 0005 — Prisma con clientes en rutas no estándar y hack de migraciones

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

`products-ms` y `orders-ms` usan Prisma en un monorepo pnpm donde el cliente generado debe quedar
accesible desde la raíz y ser compatible con las imágenes Alpine de producción. Además, `orders-ms`
necesita aplicar migraciones en su imagen final sin conservar todas las dependencias de desarrollo.

## Decisión

Cada `schema.prisma` fija `generator client.output` a `node_modules/@prisma/products-client`,
`node_modules/@prisma/orders-client` o `node_modules/@prisma/auth-client`, con
`binaryTargets = ["native", "linux-musl-openssl-3.0.x"]`. Las migraciones viven en
`apps/<app>/prisma/migrations`. Los `Dockerfile.prod` de `orders-ms`, `products-ms` y `auth-ms`
respaldan y restauran el CLI de Prisma alrededor de `pnpm prune --prod` para poder ejecutar
`prisma migrate deploy` al iniciar el contenedor.

## Consecuencias

- Los imports usan `@prisma/products-client` / `@prisma/orders-client` / `@prisma/auth-client`,
  nunca `@prisma/client`.
- Tras un install limpio o un cambio de schema hay que correr `make prisma-generate`.
- El hack de los Dockerfiles es frágil: no debe quitarse sin reemplazar la estrategia de
  migraciones (por ejemplo, una task one-off de despliegue, ver ADR 0009).
- Ejecutar `migrate deploy` al arrancar cada task puede generar carreras con múltiples instancias.
