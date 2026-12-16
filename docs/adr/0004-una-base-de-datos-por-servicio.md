# 0004 — Una base de datos por servicio

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

Cada servicio tiene necesidades de datos distintas: usuarios, catálogo con stock y órdenes con
ítems y pagos. Compartir una base o un esquema acoplaría esquemas y despliegues.

## Decisión

Cada servicio es dueño de su persistencia, pero los tres usan el mismo motor (PostgreSQL) con
Prisma y una base lógica separada:

- `auth-ms`: PostgreSQL `auth_db` (`auth_app`), Prisma `@prisma/auth-client`, tabla `users` con
  `email` único.
- `products-ms`: PostgreSQL `products_db` (`products_app`), Prisma `@prisma/products-client`,
  tabla `Product`; sin auto-seed.
- `orders-ms`: PostgreSQL `orders_db` (`orders_app`), Prisma `@prisma/orders-client`, tablas
  `orders`, `orders_has_items` y `paid_orders`.

En desarrollo local las tres bases viven en un solo contenedor PostgreSQL; en AWS (futuro) en una
sola instancia RDS PostgreSQL con tres bases y tres usuarios. Los IDs son UUID v7 nativos.

La validación de productos para una orden se hace por NATS (`validateProducts`), no por join entre
bases.

## Consecuencias

- No hay integridad referencial entre servicios; las invariantes (stock, totales) se sostienen con
  llamadas NATS y lógica de aplicación. `OrderItem.productId` y `Order.userId` son UUID lógicos.
- Cada base tiene su propio usuario, migraciones y respaldo lógico; comparten instancia/motor, por lo
  que un fallo de la instancia afecta a los tres. Separarlos a futuro solo requiere cambiar el
  `DATABASE_URL` de cada task.
- Un solo motor que operar y parchear (RDS PostgreSQL), sin SQLite efímero ni MongoDB/DocumentDB.
- Rollback de esquema: Prisma no genera `down`; se usa forward-fix o `migrate reset` en dev.
