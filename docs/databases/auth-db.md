# auth_db — `auth-ms`

| | |
| --- | --- |
| **Motor** | PostgreSQL (`auth_db`) |
| **Dueño** | `apps/auth-ms` (microservicio NATS) |
| **Usuario local** | `auth_app` · `postgresql://auth_app:123456@localhost:5432/auth_db?schema=public` |
| **Cliente Prisma** | `@prisma/auth-client` (`apps/auth-ms/prisma/schema.prisma`) |
| **Migración** | `apps/auth-ms/prisma/migrations/20261216150000_init` (baseline PostgreSQL) |

## Tabla `users`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` — UUID v7 generado por Prisma en el cliente, no hay default en la base |
| `name` | `text` | NO | — | Nombre visible |
| `email` | `text` | NO | — | Único (`users_email_key`) |
| `password` | `text` | NO | — | Hash bcrypt (cost 10); nunca se devuelve en las respuestas |
| `is_system_user` | `boolean` | NO | `false` | `isSystemUser`; marca al admin inicial |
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
  normales (`is_system_user = false`). Rechaza email duplicado con `400`.
- **Primer admin:** `POST /api/auth/setup` comprueba `auth.hasSystemUser` y, si no existe un
  `is_system_user = true`, crea el primero. El servicio `auth.setup` crea con `isSystemUser = true`;
  la verificación de unicidad del admin vive en el gateway.
- **Login:** `auth.login.user` busca por `email`, compara con `bcrypt.compare` y devuelve
  `{ user, token }`. El JWT lleva `{ id, email, name }` y expira en 2 h (`JWT_SECRET`).
- **Verificación:** `auth.verify.user` recibe el token como string, valida la firma y devuelve
  `{ user: { id, email, name }, token }`; no consulta la base.
- **Sin update/delete de usuarios** en el servicio actual. No hay seeds: la base arranca vacía y el
  primer admin se crea por `POST /api/auth/setup`.
