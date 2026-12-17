# Decisiones de arquitectura (ADR)

Registro corto de las decisiones técnicas del proyecto y su porqué. Cada nota explica el contexto,
la decisión tomada y sus consecuencias para que futuros cambios no las deshagan sin querer.

## Estados

- **Propuesta:** en discusión, todavía no aplicada.
- **Aceptada:** vigente en el código.
- **Reemplazada por NNNN:** ya no aplica; la reemplaza otra nota.
- **Obsoleta:** dejó de ser relevante sin reemplazo.

## Cómo agregar una

1. Copiá la plantilla de abajo en `docs/adr/NNNN-titulo-corto.md` con el siguiente número libre.
2. Mantené la nota corta (una página); enlazá `docs/ARCHITECTURE.md` para el detalle operativo.
3. En el PR la nota va como **Propuesta**; al aprobarse el cambio pasa a **Aceptada**.

### Plantilla

```md
# NNNN — Título breve

- **Estado:** Propuesta
- **Fecha:** YYYY-MM-DD

## Contexto

Qué problema o restricción motivó la decisión.

## Decisión

Qué se decide, en una o dos frases concretas.

## Consecuencias

Qué habilita, qué cuesta y qué habría que revisar si cambia.
```

## Índice

| ADR | Decisión | Estado |
| --- | --- | --- |
| [0001](0001-monorepo-pnpm.md) | Monorepo pnpm con apps NestJS y SPA Vue | Aceptada |
| [0002](0002-nats-como-transporte.md) | NATS como transporte entre microservicios | Aceptada |
| [0003](0003-gateway-bff-y-autenticacion-jwt.md) | Gateway BFF y autenticación JWT delegada a `auth-ms` | Reemplazada por 0012 |
| [0004](0004-una-base-de-datos-por-servicio.md) | Una base de datos por servicio | Aceptada |
| [0005](0005-prisma-con-clientes-no-estandar.md) | Prisma con clientes en rutas no estándar y hack de migraciones | Aceptada |
| [0006](0006-payments-ms-hibrido-rest-y-nats.md) | `payments-ms` híbrido REST + NATS con llamado directo del browser | Reemplazada por 0011 |
| [0007](0007-configuracion-por-entorno.md) | Configuración por entorno: `.env`, defaults locales y `VITE_*` build-time | Aceptada |
| [0008](0008-desarrollo-hibrido-y-dockerfiles-prod.md) | Desarrollo híbrido y solo `Dockerfile.prod` | Aceptada |
| [0009](0009-destino-aws-ecs-ecr-terraform.md) | Destino AWS con ECS + ECR + Terraform | Propuesta |
| [0010](0010-postgresql-unico-y-uuid-v7.md) | PostgreSQL único con 3 bases, Prisma en los 3 servicios y UUID v7 | Aceptada |
| [0011](0011-payments-ms-solo-nats-y-gateway-unico-http.md) | `payments-ms` solo NATS y `client-gateway` como único ingreso HTTP | Aceptada |
| [0012](0012-sesiones-cookie-http-only.md) | Sesiones por cookie HttpOnly en el BFF con CSRF | Aceptada |
| [0013](0013-avatares-s3-lambda-webp.md) | Avatares en S3 con presigned URLs y procesamiento WebP en Lambda | Aceptada |
