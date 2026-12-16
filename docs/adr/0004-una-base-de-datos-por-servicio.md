# 0004 — Una base de datos por servicio

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

Cada servicio tiene necesidades de datos distintas: usuarios, catálogo con stock y órdenes con
ítems y pagos. Compartir una base acoplaría esquemas y despliegues.

## Decisión

Cada servicio es dueño de su persistencia:

- `auth-ms`: MongoDB con driver nativo (`users`), sin Prisma.
- `products-ms`: SQLite con Prisma (`Product`), con auto-seed si la base está vacía.
- `orders-ms`: PostgreSQL con Prisma (`orders`, `orders_has_items`, `paid_orders`).

La validación de productos para una orden se hace por NATS (`validateProducts`), no por join entre
bases.

## Consecuencias

- No hay integridad referencial entre servicios; las invariantes (stock, totales) se sostienen con
  llamadas NATS y lógica de aplicación.
- Cada base se respalda y migra por separado; hay que operar tres motores distintos.
- SQLite de `products-ms` es simple en local pero problemático en contenedores efímeros: en AWS
  requerirá EFS o migrar a una base gestionada (pendiente en ADR 0009).
