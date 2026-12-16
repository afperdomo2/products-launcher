# 0010 — PostgreSQL único con 3 bases y UUID v7

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

`products-ms` usaba SQLite en archivo local (inviable en contenedores efímeros como ECS/Fargate),
`auth-ms` usaba MongoDB con el driver nativo (una sola colección, sin índice único en `email` y sin
migraciones) y `orders-ms` usaba PostgreSQL. Eran tres motores para tres servicios pequeños, con IDs
inconsistentes (`Int` autoincremental en productos, UUID v4 en órdenes, ObjectId en usuarios).

El proyecto se usa como laboratorio de despliegue en la nube; se busca minimizar piezas a operar y
tener una base limpia para practicar.

## Decisión

- Migrar `products-ms` y `auth-ms` a **PostgreSQL + Prisma**, convergiendo con `orders-ms` en un
  único motor: en local un contenedor con 3 bases (`orders_db`, `products_db`, `auth_db`) y un usuario
  por base; en AWS una sola instancia RDS PostgreSQL (Single-AZ para el lab) con las 3 bases.
- Estandarizar todos los IDs a **UUID v7** (`@default(uuid(7)) @db.Uuid`, tipo nativo `uuid`).
  `OrderItem.productId` y `Order.userId` pasan a UUID string.
- Eliminar el auto-seed de `products-ms`; las bases arrancan vacías y los datos fake se cargan por
  comandos/scripts manuales.
- Recrear las migraciones como baseline PostgreSQL por servicio; sin migraciones `down` (forward-fix o
  `migrate reset` en dev).
- Actualizar contratos HTTP/DTOs/frontend a IDs UUID y regenerar los diagramas de arquitectura.

## Consecuencias

- Un solo motor que operar, respaldar y proteger; menos costo operativo en AWS (sin DocumentDB/Atlas).
- `auth-ms` gana `email` único, constraints y transacciones; `products-ms` gana tipo `uuid`, constraints
  y persistencia gestionada.
- UUID v7 es ordenable por tiempo y tiene mejor localidad de índices que v4, pero los IDs son más
  largos (16 bytes en `uuid`) y rompen cualquier contrato que esperara números.
- Prisma no tiene `migrate down`; el rollback es forward-fix o reset destructivo en local.
- Los diagramas (`docs/diagrams/development-environment.html` y PNG claro/oscuro) y la documentación
  operativa reflejan un único PostgreSQL con 3 bases.
