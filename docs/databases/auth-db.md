# auth_db — `auth-ms`

| | |
| --- | --- |
| **Motor** | PostgreSQL (`auth_db`) |
| **Dueño** | `apps/auth-ms` (microservicio NATS) |
| **Usuario local** | `auth_app` · `postgresql://auth_app:123456@localhost:5432/auth_db?schema=public` |
| **Cliente Prisma** | `@prisma/auth-client` (`apps/auth-ms/prisma/schema.prisma`) |
| **Migración** | `apps/auth-ms/prisma/migrations/20261216150000_init` + `20261217000000_add_user_role` |

## Tabla `users`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` — UUID v7 generado por Prisma en el cliente, no hay default en la base |
| `name` | `text` | NO | — | Nombre visible |
| `email` | `text` | NO | — | Único (`users_email_key`) |
| `password` | `text` | NO | — | Hash bcrypt (cost 10); nunca se devuelve en las respuestas |
| `role` | `"Role"` (enum) | NO | `'CUSTOMER'` | `ADMIN` o `CUSTOMER`; un solo rol por usuario |
| `created_at` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | `created_at` (`@default(now())`) |
| `updated_at` | `timestamp(3)` | NO | — | Lo actualiza Prisma con `@updatedAt` |

### Constraints e índices

- `users_pkey`: primary key sobre `id`.
- `users_email_key`: índice único sobre `email`.

## Relaciones

No tiene claves foráneas locales ni recibe FKs de otras bases. `orders_db.orders.user_id` es una
**referencia lógica** a `users.id` (sin FK; ver [DATABASE_MER.md](../DATABASE_MER.md)).

## Reglas de negocio y ciclo de vida

- **Registro:** `authRegister` (expuesto por el gateway como `POST /api/auth/register`) crea usuarios
  con rol `CUSTOMER` (el rol no se puede inyectar desde el body). Rechaza email duplicado con `400`.
- **Primer admin:** `POST /api/auth/setup` comprueba `auth.hasSystemUser` (existe algún `role = 'ADMIN'`)
  y, si no existe, crea el primero con rol `ADMIN`; la verificación de unicidad del admin vive en el
  gateway.
- **Login:** `auth.login.user` busca por `email`, compara con `bcrypt.compare` y devuelve
  `{ user, token }`. El JWT lleva `{ id, email, name, role }` y expira en 2 h (`JWT_SECRET`).
- **Verificación:** `auth.verify.user` recibe el token como string, valida la firma, consulta el `User`
  por `id` en la base (para reflejar rol y cuentas eliminadas de inmediato) y devuelve
  `{ user, token }` con un token renovado.
- **CRUD de usuarios (solo `ADMIN`):** `users.*` crea/lista/consulta/actualiza/elimina usuarios. El rol
  es editable salvo que sea el último `ADMIN` (`400`); no se permite eliminar la propia cuenta ni al
  último administrador. No hay seeds: la base arranca vacía.
