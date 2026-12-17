# auth_db — `auth-ms`

| | |
| --- | --- |
| **Motor** | PostgreSQL (`auth_db`) |
| **Dueño** | `apps/auth-ms` (microservicio NATS) |
| **Usuario local** | `auth_app` · `postgresql://auth_app:123456@localhost:5432/auth_db?schema=public` |
| **Cliente Prisma** | `@prisma/auth-client` (`apps/auth-ms/prisma/schema.prisma`) |
| **Migración** | `apps/auth-ms/prisma/migrations/20261216150000_init` + `20261217000000_add_user_role` + `20261217010000_add_sessions` + `20261217020000_add_user_avatar` |

## Tabla `users`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7))` — UUID v7 generado por Prisma en el cliente, no hay default en la base |
| `name` | `text` | NO | — | Nombre visible |
| `email` | `text` | NO | — | Único (`users_email_key`) |
| `password` | `text` | NO | — | Hash bcrypt (cost 10); nunca se devuelve en las respuestas |
| `role` | `"Role"` (enum) | NO | `'CUSTOMER'` | `ADMIN` o `CUSTOMER`; un solo rol por usuario |
| `avatar_id` | `uuid` | SÍ | `NULL` | ID del último intento de avatar (UUID v7); único |
| `avatar_key` | `text` | SÍ | `NULL` | Key S3 del WebP final (`users/{userId}/img-{avatarId}-avatar.webp`); solo cuando está `READY` |
| `avatar_original_key` | `text` | SÍ | `NULL` | Key S3 del original subido (`users/{userId}/img-{avatarId}-original.{ext}`) |
| `avatar_status` | `"AvatarStatus"` (enum) | SÍ | `NULL` | `PROCESSING` (esperando Lambda) o `READY` (WebP disponible); `NULL` = sin foto |
| `created_at` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | `created_at` (`@default(now())`) |
| `updated_at` | `timestamp(3)` | NO | — | Lo actualiza Prisma con `@updatedAt` |

### Constraints e índices

- `users_pkey`: primary key sobre `id`.
- `users_email_key`: índice único sobre `email`.
- `users_avatar_id_key`: índice único sobre `avatar_id` (permite `NULL` repetidos).

## Tabla `sessions`

| Columna SQL | Tipo | Null | Default | Prisma / notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | NO | — | `@id @default(uuid(7)) @db.Uuid` |
| `token_hash` | `text` | NO | — | SHA-256 del token de sesión; único (`sessions_token_hash_key`), nunca se guarda el token plano |
| `user_id` | `uuid` | NO | — | FK a `users.id` con `ON DELETE CASCADE` |
| `created_at` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | Inicio de la sesión (tope absoluto `SESSION_MAX_DAYS` se calcula desde acá) |
| `last_used_at` | `timestamp(3)` | NO | `CURRENT_TIMESTAMP` | Última validación exitosa |
| `expires_at` | `timestamp(3)` | NO | — | Expiración deslizante (`SESSION_TTL_DAYS`, tope `SESSION_MAX_DAYS`) |
| `revoked_at` | `timestamp(3)` | SÍ | `NULL` | Fecha de logout/revocación; si tiene valor la sesión no vale |

### Constraints e índices

- `sessions_pkey`: primary key sobre `id`.
- `sessions_token_hash_key`: único sobre `token_hash`.
- `sessions_user_id_idx`: índice por usuario.
- `sessions_expires_at_idx`: índice por expiración.
- `sessions_user_id_fkey`: FK a `users(id)` con `ON DELETE CASCADE`.

## Relaciones

`users` 1 → N `sessions` (local, con FK y borrado en cascada). `orders_db.orders.user_id` es una
**referencia lógica** a `users.id` (sin FK; ver [DATABASE_MER.md](../DATABASE_MER.md)).

## Reglas de negocio y ciclo de vida

- **Registro:** `authRegister` (expuesto por el gateway como `POST /api/auth/register`) crea usuarios
  con rol `CUSTOMER` (el rol no se puede inyectar desde el body). Rechaza email duplicado con `400`.
- **Primer admin:** `POST /api/auth/setup` comprueba `auth.hasSystemUser` (existe algún `role = 'ADMIN'`)
  y, si no existe, crea el primero con rol `ADMIN`; la verificación de unicidad del admin vive en el
  gateway.
- **Login / registro / setup:** `auth.login.user`, `authRegister` y `auth.setup` devuelven
  `{ user, sessionToken }`. El gateway guarda solo `sessionToken` en una cookie `HttpOnly`; en DB queda
  el hash SHA-256 de la sesión con expiración deslizante (`SESSION_TTL_DAYS`, default 7) y tope
  absoluto (`SESSION_MAX_DAYS`, default 30).
- **Verificación:** `auth.verify.user` recibe el token de sesión como string, busca la sesión por hash,
  rechaza sesiones revocadas/vencidas, consulta el `User` actual (rol y cuentas eliminadas se reflejan
  de inmediato) y devuelve `{ user }` actualizando `last_used_at`/`expires_at`.
- **Logout y revocación:** `auth.logout` marca `revoked_at` de la sesión; cambiar la contraseña revoca
  las demás sesiones del usuario; eliminar un usuario borra sus sesiones en cascada.
- **CRUD de usuarios (solo `ADMIN`):** `users.*` crea/lista/consulta/actualiza/elimina usuarios. El rol
  es editable salvo que sea el último `ADMIN` (`400`); no se permite eliminar la propia cuenta ni al
  último administrador. Al eliminar un usuario se borran best-effort sus objetos S3 bajo `users/{id}/`.
  No hay seeds: la base arranca vacía.
- **Avatares (autoservicio, cualquier usuario autenticado):** `avatars.presign` valida extensión y
  `Content-Type` (JPG/PNG/WEBP, ≤ 5 MB) y firma un `PUT` a S3; `avatars.confirm` verifica el original
  con `HeadObject`, guarda `avatar_id`/`avatar_original_key`/`PROCESSING`, y si el WebP ya existe en S3
  lo marca `READY` (carrera callback/confirm); `avatars.processed` (callback interno con API key) valida
  `avatar_key` y pasa a `READY`; `avatars.refresh` reconcilia `PROCESSING` contra S3 y marca `READY` si
  el WebP existe. Al reemplazar un avatar se borran best-effort el original y el WebP anteriores. Las
  keys S3 nunca se exponen en las respuestas: solo `avatarUrl` pública y `avatarStatus`.
