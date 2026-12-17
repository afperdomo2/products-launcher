# Bases de datos

El proyecto usa **un único motor PostgreSQL** con **tres bases lógicas**, una por microservicio. En
desarrollo local viven en el contenedor `db-pg` (`docker-compose.dev.yaml`) y se crean con
`docker/postgres/init/01-databases.sql`; en AWS (futuro) serán tres bases en una sola instancia RDS
PostgreSQL (ver [ADR 0004](../adr/0004-una-base-de-datos-por-servicio.md) y
[ADR 0010](../adr/0010-postgresql-unico-y-uuid-v7.md)).

| Base | Servicio dueño | Usuario local | Cliente Prisma | Tablas | Detalle |
| --- | --- | --- | --- | --- | --- |
| `auth_db` | `auth-ms` | `auth_app` | `@prisma/auth-client` | `users`, `sessions` | [auth-db.md](auth-db.md) |
| `products_db` | `products-ms` | `products_app` | `@prisma/products-client` | `"Product"`, `"Favorite"` | [products-db.md](products-db.md) |
| `orders_db` | `orders-ms` | `orders_app` | `@prisma/orders-client` | `orders`, `orders_has_items`, `paid_orders` | [orders-db.md](orders-db.md) |

`payments-ms` no tiene base de datos propia.

![Modelo entidad-relación de las tres bases](../diagrams/database-mer.png)

> Diagrama y relaciones en [DATABASE_MER.md](../DATABASE_MER.md) ·
> [versión HTML autocontenida](../diagrams/database-mer.html).

## Convenciones

- **IDs UUID v7:** todas las claves primarias y referencias usan `uuid` nativo
  (`@default(uuid(7)) @db.Uuid`). La API valida UUID v7 en DTOs y `ParseUUIDPipe`.
- **Sin integridad referencial entre bases:** cada base es dueña de sus tablas y las referencias
  cruzan servicios como UUID lógicos. `orders.user_id` apunta a `auth_db.users.id` y
  `orders_has_items.product_id` a `products_db."Product".id`; las invariantes se sostienen por
  sesión/NATS y lógica de aplicación (ver [ADR 0004](../adr/0004-una-base-de-datos-por-servicio.md)).
- **Migraciones:** cada servicio tiene una baseline PostgreSQL en `apps/<app>/prisma/migrations`
  (`20261216150000_init`) y migraciones incrementales (`20261217000000_add_user_role`,
  `20261217000000_add_favorites`, `20261217010000_add_sessions`). Prisma no genera `migrate down`: el rollback es forward-fix o
  `migrate reset` destructivo en desarrollo. En las imágenes `Dockerfile.prod` los tres servicios
  ejecutan `prisma migrate deploy` al iniciar.
- **Sin seeds:** las bases arrancan vacías. El primer admin de `auth-ms` se crea por
  `POST /api/auth/setup`; el catálogo y las órdenes se cargan con SQL o scripts manuales.
- **Nombres:** `auth_db` y `orders_db` usan columnas `snake_case` con `@map`; `products_db`
  conserva identificadores PascalCase entrecomillados (`"Product"`, `"createdAt"`, ...), que hay
  que citar en SQL manual.
- **Montos:** los importes se guardan como `double precision` (Prisma `Float`), no como `numeric`
  ni enteros en centavos.

## Relaciones entre bases

| Origen | Destino | Tipo | Cardinalidad | Cómo se sostiene |
| --- | --- | --- | --- | --- |
| `orders.user_id` | `users.id` (`auth_db`) | Referencia lógica, sin FK | N órdenes → 1 usuario | El gateway copia el `id` del usuario de la sesión verificada a `userId`; no se consulta `auth_db` |
| `"Favorite"."userId"` | `users.id` (`auth_db`) | Referencia lógica, sin FK | N favoritos → 1 usuario | El gateway toma el `userId` del usuario de la sesión verificada |
| `orders_has_items.product_id` | `"Product".id` (`products_db`) | Referencia lógica, sin FK | N ítems → 1 producto | `orders-ms` llama `validateProducts` por NATS al crear y al leer órdenes |
| `orders_has_items.order_id` | `orders.id` (`orders_db`) | FK real | 1 orden → N ítems | FK nullable con `ON DELETE SET NULL` |
| `paid_orders.order_id` | `orders.id` (`orders_db`) | FK real, única | 1 orden → 0..1 pago | FK con `ON DELETE RESTRICT`; `order_id` y `payment_id` únicos |
