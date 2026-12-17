# orders_db — `orders-ms`

| | |
| --- | --- |
| **Motor** | PostgreSQL (`orders_db`) |
| **Dueño** | `apps/orders-ms` (microservicio NATS) |
| **Usuario local** | `orders_app` · `postgresql://orders_app:123456@localhost:5432/orders_db?schema=public` |
| **Cliente Prisma** | `@prisma/orders-client` (`apps/orders-ms/prisma/schema.prisma`) |
| **Migración** | `apps/orders-ms/prisma/migrations/20261216150000_init` (baseline PostgreSQL) |

## Enum `"OrderStatus"`

Valores: `PENDING`, `PAID`, `DELIVERED`, `CANCELLED`. Es un tipo enum nativo de PostgreSQL; el
valor por defecto de `orders.status` es `PENDING`.

## Tablas

### `orders`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` (UUID v7 generado por Prisma) |
| `user_id` | `uuid` | NO | — | `userId`; referencia lógica a `auth_db.users.id` (sin FK) |
| `total_amount` | `double precision` | NO | — | `totalAmount`; suma de `precio * cantidad` al crear |
| `total_items` | `integer` | NO | — | `totalItems`; suma de cantidades |
| `status` | `"OrderStatus"` | NO | `'PENDING'` | Estado de la orden |
| `paid` | `boolean` | NO | `false` | Se marca `true` al procesar el pago |
| `created_at` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | `@default(now())` |
| `updated_at` | `timestamp(3)` | NO | — | Lo actualiza Prisma con `@updatedAt` |

### `orders_has_items`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` |
| `product_id` | `uuid` | NO | — | `productId`; referencia lógica a `products_db."Product".id` (sin FK) |
| `quantity` | `integer` | NO | — | Cantidad pedida |
| `price` | `double precision` | NO | — | Precio unitario **capturado al crear la orden** (snapshot) |
| `order_id` | `uuid` | YES | `NULL` | `orderId`; FK a `orders.id` |

### `paid_orders`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` |
| `order_id` | `uuid` | NO | — | `orderId`; FK única a `orders.id` (relación 1:0..1) |
| `payment_id` | `text` | NO | — | Identificador de pago de PayPal; único |
| `total_paid` | `double precision` | NO | — | `totalPaid` informado por el pago |
| `currency` | `text` | NO | — | Código de 3 letras; `createPaymentOrder` envía `USD` |
| `created_at` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | `@default(now())` |
| `updated_at` | `timestamp(3)` | NO | — | Lo actualiza Prisma con `@updatedAt` |

## Constraints, índices y FKs

- **PKs:** `orders_pkey` (`id`), `orders_has_items_pkey` (`id`), `paid_orders_pkey` (`id`).
- **Únicos:** `paid_orders_order_id_key` (`order_id`), `paid_orders_payment_id_key` (`payment_id`).
- **FKs:**
  - `orders_has_items_order_id_fkey`: `orders_has_items.order_id` → `orders.id`
    (`ON DELETE SET NULL`, `ON UPDATE CASCADE`). Al ser nullable, borrar una orden deja sus ítems
    huérfanos (`order_id = NULL`).
  - `paid_orders_order_id_fkey`: `paid_orders.order_id` → `orders.id`
    (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`). Impide borrar una orden que tenga pago asociado.
- **Índices:** solo los de PK y únicos. No hay índices explícitos sobre `orders.user_id`,
  `orders_has_items.product_id` ni `orders_has_items.order_id`.

## Relaciones

- `Order 1 — N OrderItem` (FK real; `OrderItem.orderId` nullable).
- `Order 1 — 0..1 PaidOrder` (FK real, `order_id` único; el pago es opcional hasta que llega el
  evento de pago).
- `Order.userId` → `auth_db.users.id`: referencia lógica sin FK.
- `OrderItem.productId` → `products_db."Product".id`: referencia lógica sin FK.

## Reglas de negocio y ciclo de vida

- **Crear orden** (`POST /api/orders`, protegido por sesión): el gateway copia `user.id` de la sesión a
  `userId`; `orders-ms` llama `{ cmd: 'validateProducts' }` por NATS, verifica
  `stock >= quantity` por ítem, calcula `totalAmount`/`totalItems` con el precio actual de
  `products_db` y crea la orden `PENDING`, `paid = false`, con sus ítems y el `price` unitario
  copiado. No descuenta stock ni abre transacción entre bases. Luego pide la URL de pago a
  `payments-ms` (`create.order`).
- **Cambio de estado** (`PATCH /api/orders/:id` / NATS `changeStatus`): actualiza `status` directo,
  sin máquina de estados; no toca `paid` ni `PaidOrder`.
- **Pago confirmado:** `payments-ms` emite `payment.created`; `orders-ms` (`processPaidOrder`) pasa
  la orden a `PAID`, `paid = true` y crea el `PaidOrder` con `paymentId`, `totalPaid` y `currency`.
  Los únicos sobre `order_id` y `payment_id` impiden duplicar el pago de una misma orden.
- **Lectura:** `findOne` incluye ítems y `PaidOrder`, y vuelve a consultar `validateProducts` por
  NATS para mostrar el nombre del producto; si un producto fue borrado en `products_db`, la lectura
  de la orden falla con `404`.
- **Borrado:** no hay endpoint para borrar órdenes; un `DELETE` manual quedaría restringido si existe
  `paid_orders` y pondría `NULL` en los ítems si no existe.
- **Sin seeds:** la base arranca vacía.
