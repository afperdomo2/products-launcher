# products_db — `products-ms`

| | |
| --- | --- |
| **Motor** | PostgreSQL (`products_db`) |
| **Dueño** | `apps/products-ms` (microservicio NATS) |
| **Usuario local** | `products_app` · `postgresql://products_app:123456@localhost:5432/products_db?schema=public` |
| **Cliente Prisma** | `@prisma/products-client` (`apps/products-ms/prisma/schema.prisma`) |
| **Migración** | `apps/products-ms/prisma/migrations/20261216150000_init` + `20261217000000_add_favorites` |

## Tabla `"Product"`

> El modelo Prisma no usa `@map`/`@@map`: los identificadores en PostgreSQL son PascalCase
> entrecomillados (`"Product"`, `"createdAt"`, `"deletedAt"`, ...).

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` — UUID v7 generado por Prisma en el cliente |
| `name` | `text` | NO | — | Nombre del producto |
| `description` | `text` | NO | — | Descripción |
| `price` | `double precision` | NO | — | Prisma `Float`; en creación debe ser positivo y admite hasta 4 decimales |
| `stock` | `integer` | NO | — | En creación debe ser `>= 0` |
| `available` | `boolean` | NO | `true` | Visible/vendible; índice |
| `createdAt` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | `@default(now())` |
| `updatedAt` | `timestamp(3)` | NO | — | Lo actualiza Prisma con `@updatedAt` |
| `deletedAt` | `timestamp(3)` | YES | `NULL` | Campo de soft delete **no usado** hoy |

### Constraints e índices

- `Product_pkey`: primary key sobre `id`.
- `Product_available_idx`: índice sobre `available`.

## Tabla `"Favorite"`

> Mismo criterio PascalCase entrecomillado que `"Product"`.

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` |
| `userId` | `uuid` | NO | — | ID lógico de `auth_db.users.id` (sin FK) |
| `productId` | `uuid` | NO | — | FK real a `"Product".id` con `ON DELETE CASCADE` |
| `createdAt` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | `@default(now())` |

### Constraints e índices

- `Favorite_pkey`: primary key sobre `id`.
- `Favorite_userId_productId_key`: índice único sobre `(userId, productId)`.
- `Favorite_userId_idx`: índice sobre `userId`.
- `Favorite_productId_fkey`: FK a `"Product"(id)` con `ON DELETE CASCADE`.

## Relaciones

`Favorite.productId` referencia `"Product".id` por FK real (al eliminar un producto se eliminan sus
favoritos). `Favorite.userId` es una **referencia lógica** a `auth_db.users.id` (sin FK entre bases).
`orders_db.orders_has_items.product_id` es una **referencia lógica** a `"Product".id` (sin FK; ver
[DATABASE_MER.md](../DATABASE_MER.md)); `orders-ms` valida los IDs por NATS con
`{ cmd: 'validateProducts' }`.

## Reglas de negocio y ciclo de vida

- **Mensajes NATS:** `create`, `findAll`, `findAllAdmin`, `findOne`, `update`, `remove` y
  `validateProducts` con payload `{ cmd: '...' }`; favoritos con `favorites.findAll`, `favorites.ids`,
  `favorites.add`, `favorites.remove` y `favorites.merge`.
- **`findAll`:** catálogo público; filtra `available = true`, pagina sobre ese total y ordena por
  `available DESC, id DESC`.
- **`findAllAdmin`:** listado completo (incluye `available = false`) para administradores, mismo
  orden y paginación.
- **`findOne`:** busca por `id` y exige `available = true`; si no, responde `404`.
- **Favoritos:** `favorites.merge` agrega solo productos existentes y con `available = true`, ignorando
  IDs inexistentes o no disponibles, y devuelve los IDs vigentes del usuario.
- **`validateProducts`:** recibe una lista de IDs, la deduplica y devuelve los productos con
  `available = true`; si falta alguno o está no disponible, lanza `404`. No valida stock (eso lo
  hace `orders-ms` con los productos devueltos).
- **`remove`:** ejecuta un `delete` físico (`prisma.product.delete`). Aunque existe la columna
  `deletedAt`, hoy no se hace soft delete ni se filtra por ella.
- **Stock:** `orders-ms` comprueba `stock >= quantity` al crear una orden, pero `products-ms` no
  descuenta stock al confirmar el pedido; no hay transacción entre servicios.
- **Sin auto-seed ni datos semilla:** la tabla arranca vacía.
