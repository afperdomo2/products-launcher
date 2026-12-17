# Modelo entidad-relación (MER)

Vista conceptual de las tres bases lógicas de Products Launcher. Cada servicio es dueño de su base
PostgreSQL (`auth_db`, `products_db`, `orders_db`) y todas las claves son **UUID v7** (`uuid`).

![Modelo entidad-relación de las tres bases](diagrams/database-mer.png)

> Fuente del diagrama: [diagrams/database-mer.html](diagrams/database-mer.html) (HTML autocontenido) ·
> [detalle por base](databases/README.md).

## Entidades

| Base | Entidad / tabla | Rol | Detalle |
| --- | --- | --- | --- |
| `auth_db` | `User` → `users` | Usuario de la aplicación con rol `ADMIN`/`CUSTOMER` y avatar opcional (`avatar_id`, `avatar_key`, `avatar_original_key`, `avatar_status`) | [auth-db.md](databases/auth-db.md) |
| `auth_db` | `Session` → `sessions` | Sesión de usuario con hash del token y expiración/revocación | [auth-db.md](databases/auth-db.md) |
| `products_db` | `Product` → `"Product"` | Catálogo, stock y disponibilidad | [products-db.md](databases/products-db.md) |
| `products_db` | `Favorite` → `"Favorite"` | Favoritos por usuario (referencia lógica a `users`) | [products-db.md](databases/products-db.md) |
| `orders_db` | `Order` → `orders` | Orden de compra (agregado raíz) | [orders-db.md](databases/orders-db.md) |
| `orders_db` | `OrderItem` → `orders_has_items` | Ítem de la orden con precio capturado | [orders-db.md](databases/orders-db.md) |
| `orders_db` | `PaidOrder` → `paid_orders` | Pago confirmado de la orden (1:0..1) | [orders-db.md](databases/orders-db.md) |

`payments-ms` no persiste datos: solo emite el evento `payment.created` que `orders-ms` convierte en
`PaidOrder`.

## Relaciones

| Origen | Destino | Tipo | Cardinalidad | Integridad |
| --- | --- | --- | --- | --- |
| `Session.userId` | `User.id` | FK real (`auth_db`) | 1 usuario → N sesiones | `ON DELETE CASCADE`; la sesión guarda el hash SHA-256 del token |
| `Order.user_id` | `User.id` | Lógica (sin FK, cruza bases) | N órdenes → 1 usuario | El gateway asigna el `id` del usuario de la sesión; `auth_db` no se consulta al crear la orden |
| `Favorite.userId` | `User.id` | Lógica (sin FK, cruza bases) | N favoritos → 1 usuario | El gateway asigna el `id` del usuario de la sesión |
| `Favorite.productId` | `Product.id` | FK real (`products_db`) | N favoritos → 1 producto | `ON DELETE CASCADE` |
| `OrderItem.product_id` | `Product.id` | Lógica (sin FK, cruza bases) | N ítems → 1 producto | `orders-ms` valida por NATS (`validateProducts`) y comprueba stock |
| `OrderItem.order_id` | `Order.id` | FK real (`orders_db`) | 1 orden → N ítems | `ON DELETE SET NULL`; columna nullable |
| `PaidOrder.order_id` | `Order.id` | FK real (`orders_db`), única | 1 orden → 0..1 pago | `ON DELETE RESTRICT`; `payment_id` también es único |

## Notas del modelo

- **Las líneas discontinuas del diagrama no son FKs:** son referencias lógicas entre servicios que
  se sostienen por la sesión verificada en `auth-ms` o NATS. No hay integridad referencial entre bases (ADR 0004).
- **`Order` es el agregado raíz** del negocio: concentra las únicas FK reales del proyecto
  (`OrderItem` y `PaidOrder`).
- **`OrderItem.price`** es un snapshot del precio del producto al crear la orden; no se actualiza si
  cambia `Product.price`.
- **`Order.status`** es el enum PostgreSQL `OrderStatus` (`PENDING`, `PAID`, `DELIVERED`,
  `CANCELLED`) y `Order.paid` es un booleano separado que se activa junto con `PaidOrder`.
- **`Product.deletedAt`** existe en el esquema, pero `products-ms` hoy hace borrado físico y no
  filtra por esa columna.
- **Índices:** PK, únicos y `Product_available_idx`, `Favorite_userId_idx`, `sessions_token_hash_key`
  (único), `sessions_user_id_idx` y `sessions_expires_at_idx`; no hay índices sobre
  `orders.user_id`, `orders_has_items.product_id` ni `orders_has_items.order_id`.
- **Montos:** `double precision` (Prisma `Float`) en todas las tablas.
- **Migraciones:** baseline `20261216150000_init` por servicio más `add_user_role`, `add_favorites`,
  `add_sessions` y `add_user_avatar`; sin `migrate down` ni seeds. Los binarios de avatares viven en S3
  (`users/*`), la DB solo guarda keys y estado.
