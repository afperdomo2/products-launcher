# 🚀 Products Launcher

<!-- CI y cobertura conectados a GitHub Actions y Codecov (OIDC, rama main). -->
[![CI](https://github.com/afperdomo2/products-launcher/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/afperdomo2/products-launcher/actions/workflows/backend-ci.yml)
[![Cobertura backend](https://codecov.io/gh/afperdomo2/products-launcher/graph/badge.svg?flag=backend&precision=1)](https://app.codecov.io/gh/afperdomo2/products-launcher)
![Licencia](https://img.shields.io/badge/licencia-PolyForm%20Noncommercial%201.0.0-blue)
![Node.js](https://img.shields.io/badge/node-20.14.0-5FA04E?logo=nodedotjs&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-10.30.3-F69220?logo=pnpm&logoColor=white)

**Qué resuelve:** una tienda en línea con catálogo de productos, carrito, órdenes y cobro con PayPal en un solo sistema.
**Para quién:** equipos y negocios que necesitan vender productos por internet y administrar su catálogo, pedidos y pagos.

> **Guías del proyecto**
> [Arquitectura y flujos](docs/ARCHITECTURE.md) · [Cómo contribuir](CONTRIBUTING.md) · [Runbook / operación](RUNBOOK.md) · [ADRs](docs/adr/README.md) · `make help`

## 🧭 Contenido

- [1. Requisitos](#requisitos)
- [2. Arquitectura](#arquitectura)
- [3. Capturas de pantalla](#capturas)
- [4. Configurar el proyecto](#configuracion)
- [5. Desarrollo local](#desarrollo)
- [6. Base de datos (Prisma)](#base-de-datos)
- [7. Build, calidad y tests](#build-calidad-tests)
- [8. Producción: imágenes Docker y destino AWS](#produccion)
- [9. Documentación](#documentacion)

<a id="requisitos"></a>

## 1. 📋 Requisitos

| Herramienta | Versión | Uso |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | `20.14.0` | Runtime de las apps NestJS y build del frontend |
| [pnpm](https://pnpm.io/) | `10.30.3` | Gestor de paquetes del workspace |
| [Docker](https://www.docker.com/) + Compose | actual | Solo para NATS y PostgreSQL local (3 bases) |

Las versiones están fijadas en los Dockerfiles de producción; podés activarlas con `corepack enable`.

```sh
node -v && pnpm -v && docker compose version
```

<a id="arquitectura"></a>

## 2. 🏗️ Arquitectura

![Diagrama del entorno de desarrollo local de Products Launcher](docs/diagrams/development-environment.png)

> Diagrama del entorno local de desarrollo: apps nativas en el host y NATS + PostgreSQL (3 bases) en Docker.
> Variantes: [tema oscuro](docs/diagrams/development-environment-dark.png) ·
> [HTML autocontenido](docs/diagrams/development-environment.html). Más detalle en
> [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#entornos). Staging y producción en AWS (ECS + ECR + Terraform)
> están pendientes a futuro.

| Capa | Tecnologías |
| --- | --- |
| Frontend | Vue 3, Vite, Pinia, Vue Router |
| Backend | NestJS 10, NATS, sesiones con cookie HttpOnly |
| Datos | PostgreSQL + Prisma (una base por microservicio: `orders_db`, `products_db`, `auth_db`) · IDs UUID v7 |
| Pagos | PayPal (API + webhooks) |
| Contenedores / despliegue | `Dockerfile.prod` por servicio · AWS ECS + ECR + Terraform (pendiente) |

<a id="capturas"></a>

## 3. 📸 Capturas de pantalla

> [!NOTE]
> **Pendiente:** todavía no hay capturas de pantalla de la aplicación. Cuando estén disponibles se agregarán
> en esta sección (catálogo, carrito, checkout con PayPal, órdenes, login/setup y administración de productos).

<a id="configuracion"></a>

## 4. ⚙️ Configurar el proyecto

### 4.1 Variables de entorno

| Archivo | Origen | Contenido |
| --- | --- | --- |
| `.env` | `.env.example` | Configuración y secretos de las apps (`NATS_SERVERS`, PayPal, `BASE_URL`; sesión opcional con defaults; variables de avatar/S3 e `INTERNAL_API_KEY` con placeholders vacíos que en dev completan los scripts) |
| `frontend/.env` | `frontend/.env.example` | Variables `VITE_*` que lee Vite en desarrollo |

```sh
cp .env.example .env
cp frontend/.env.example frontend/.env
# o directamente: make env-dev
```

> [!IMPORTANT]
> Completá manualmente en `.env` los valores sin default: las credenciales de PayPal
> (`PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`). Las variables de sesión tienen defaults (`SESSION_TTL_DAYS=7`,
> `SESSION_MAX_DAYS=30`, `COOKIE_SECURE` automático en producción). Para avatares en dev, los scripts
> `start:dev:auth-ms` y `start:dev:client-gateway` usan defaults locales de S3 e `INTERNAL_API_KEY`;
> las credenciales AWS locales se exportan en la shell con
> `eval "$(aws configure export-credentials --format env)"` (nunca van en `.env`).

### 4.2 Instalación inicial

```sh
make setup                      # .env + frontend/.env + pnpm install + clientes Prisma
make infra-up                   # NATS :4222/:8222 + PostgreSQL :5432 (3 bases)
make db-migrate-deploy          # aplica migraciones de orders-ms, products-ms y auth-ms
```

<a id="desarrollo"></a>

## 5. 💻 Desarrollo local (recomendado: apps nativas + infra Docker)

`docker-compose.dev.yaml` levanta **solo infraestructura** (NATS y un PostgreSQL con 3 bases:
`orders_db`, `products_db` y `auth_db`). Las apps y el frontend corren nativas en el host con hot reload y debug.

```sh
# Día a día (elegí una opción)
make dev-client-gateway         # un servicio en watch (en otra terminal: make frontend-dev)
make dev-auth-ms                # auth-ms | dev-orders-ms | dev-payments-ms | dev-products-ms
make dev                        # todos los servicios + frontend en paralelo
make frontend-dev               # Vite en http://localhost:3010

# Infraestructura
make infra-ps
make infra-logs SERVICE=nats-server
make infra-down                 # conserva volúmenes; infra-down-v los borra (borra datos)
```

También sirven los scripts de pnpm directamente: `pnpm start:dev:<app>`, `pnpm frontend:dev`,
`pnpm dev` (acepta `client-gateway`, `auth-ms`, `products-ms`, `orders-ms`, `payments-ms`, `frontend`
y aliases como `gateway`, `auth`, `products`, `orders`, `payments`, `web`), `pnpm infra:up` / `pnpm infra:down`.

### Servicios y URLs locales

| Servicio | URL | Notas |
| --- | --- | --- |
| Frontend | <http://localhost:3010> | Vite dev server |
| Client Gateway | <http://localhost:3000> | Swagger en `/api/docs` (incluye Payments) |
| Monitor NATS | <http://localhost:8222> | Estado del broker local |

- `payments-ms` es solo NATS (no expone HTTP); todo el frontend entra por el gateway.
- Los scripts fijan por defecto `PORT` y `DATABASE_URL` locales de cada servicio: gateway `:3000`,
  payments `:3003` (solo para validación de config; no escucha HTTP) y las 3 bases en el PostgreSQL
  local (`:5432`): `orders_app`/`orders_db`, `products_app`/`products_db` y `auth_app`/`auth_db` (se pueden
  sobreescribir exportando la variable en la shell).
- Webhook de PayPal: `BASE_URL` en `.env` debe ser una URL pública HTTPS terminada en `/api`
  (en local se puede usar ngrok para exponer el gateway `:3000`). Las redirecciones post-pago usan
  `FRONTEND_RETURN_URL` y `FRONTEND_CANCEL_URL`.

### Avatares y AWS dev

Las fotos de perfil se suben directo a S3 con URL prefirmada y una Lambda las convierte a WebP
256×256. El bucket, la cola SQS/DLQ, la Lambda y las alarmas CloudWatch los gestiona Terraform en
`infra/terraform/environments/dev`. Para que la Lambda en AWS pueda avisar al gateway local:

```sh
make dev       # en una terminal: apps + frontend
make tunnel    # en otra: cloudflared hacia :3000 e instrucciones de dónde pegar la URL
# pegar la URL https://*.trycloudflare.com en infra/terraform/environments/dev/terraform.tfvars
# como backend_api_url (sin /api) y aplicar:
make tf-plan-dev && make tf-apply-dev
```

Si la URL del túnel cambia, hay que repetir el paso 2 y 3. El flujo completo, permisos y recuperación
ante callbacks perdidos están en [docs/ARCHITECTURE.md #3.5](docs/ARCHITECTURE.md#35-avatares-e-imágenes-s3--sqs--lambda)
y en [RUNBOOK.md](RUNBOOK.md#avatares-e-imágenes-s3--sqs--lambda).

<a id="base-de-datos"></a>

## 6. 🗄️ Base de datos (Prisma)

| Servicio | Motor | Acceso | Base / usuario local |
| --- | --- | --- | --- |
| `auth-ms` | PostgreSQL | Prisma `@prisma/auth-client` (`User`) | `auth_db` / `auth_app` |
| `orders-ms` | PostgreSQL | Prisma `@prisma/orders-client` (`Order`, `OrderItem`, `PaidOrder`) | `orders_db` / `orders_app` |
| `products-ms` | PostgreSQL | Prisma `@prisma/products-client` (`Product`) | `products_db` / `products_app` |

- Un solo PostgreSQL local (y en AWS, una sola instancia RDS) con **3 bases lógicas y 3 usuarios**;
  `docker/postgres/init/01-databases.sql` las crea al inicializar el volumen.
- Todos los IDs son **UUID v7** (`@default(uuid(7)) @db.Uuid`, tipo nativo `uuid`).
- **No hay seeds automáticos**: las bases arrancan vacías; `auth-ms` crea el primer admin vía
  `POST /api/auth/setup` y los datos fake se cargan manualmente con SQL o scripts.
- Migraciones: cada servicio tiene su baseline en `prisma/migrations`; se aplican con
  `prisma migrate deploy`. No hay migraciones `down`: el rollback es forward-fix con una nueva
  migración o `migrate reset` en desarrollo (destructivo).
- Los clientes se generan en rutas no estándar (`node_modules/@prisma/products-client`,
  `node_modules/@prisma/orders-client` y `node_modules/@prisma/auth-client`); tras un install limpio o
  cambio de schema:

```sh
make prisma-generate            # o pnpm prisma:generate
```

Targets disponibles (por defecto apuntan a la infra local; se pueden sobreescribir con
`ORDERS_DATABASE_URL=...` / `PRODUCTS_DATABASE_URL=...` / `AUTH_DATABASE_URL=...`):

```sh
make db-migrate-deploy          # aplica migraciones de las 3 bases

# orders-ms (PostgreSQL)
make db-orders-migrate-deploy
make db-orders-migrate-dev
make db-orders-migrate-status
make db-orders-migrate-reset
make db-orders-studio

# products-ms (PostgreSQL)
make db-products-migrate-deploy
make db-products-migrate-dev
make db-products-migrate-status
make db-products-migrate-reset
make db-products-studio

# auth-ms (PostgreSQL)
make db-auth-migrate-deploy
make db-auth-migrate-dev
make db-auth-migrate-status
make db-auth-migrate-reset
make db-auth-studio
```

<a id="build-calidad-tests"></a>

## 7. 🧪 Build, calidad y tests

```sh
make build                      # compila los 5 microservicios (o make build-<app>)
make frontend-build             # vue-tsc && vite build
make lint                       # ESLint --fix sobre apps/ y libs/
make format                     # Prettier sobre apps/ y libs/
make frontend-lint
make frontend-format
make test                       # Jest (tests unitarios de apps y libs)
make test-cov                   # Jest con cobertura + umbral (genera ./coverage)
```

Los tests unitarios usan mocks y `test/setup-env.js`, así que no necesitan `.env`, NATS ni
PostgreSQL. `jest.config.js` exige un umbral global de cobertura (**95% statements/lines, 90%
branches/functions**); `make test-cov` y el CI fallan si no se alcanza. El reporte HTML local queda
en `coverage/lcov-report/index.html`.

El workflow `.github/workflows/backend-ci.yml` instala dependencias, genera los clients de Prisma y
ejecuta `jest --ci --coverage` en PRs a `main` y al integrar cambios de backend a `main`. La cobertura
se publica en [Codecov](https://app.codecov.io/gh/afperdomo2/products-launcher) con OIDC (sin
secretos, flag `backend`) y también queda como artifact `backend-coverage`; el badge del README
refleja la rama `main`.

`pnpm build` sin sufijo solo compila `client-gateway`; usá `pnpm build:<app>`
(`client-gateway | auth-ms | products-ms | orders-ms | payments-ms`).
Salida: `dist/apps/<app>/src/main.js`.

<a id="produccion"></a>

## 8. 🚀 Producción: imágenes Docker y destino AWS

> [!WARNING]
> **Pendiente (a futuro):** el despliegue en **AWS ECS + ECR con Terraform** para staging/producción
> todavía no está implementado. Los `Dockerfile.prod` de cada app (`apps/<app>/Dockerfile.prod`,
> `frontend/Dockerfile.prod`) son multi-stage y ya están preparados como artefactos de esas imágenes.

### 8.1 Construir imágenes

```sh
# El contexto de build es siempre la raíz del repo
docker build -f apps/auth-ms/Dockerfile.prod -t auth-ms .

# Frontend: sin variables build-time de pagos; usa /api del gateway
docker build -f frontend/Dockerfile.prod -t frontend .
```

### 8.2 Configuración y secretos

No hay `docker-compose.prod.yaml` ni `.env.production.example` en el repo: la configuración de
staging/producción se gestionará con variables y `secrets` de ECS inyectados por Terraform.
`.dockerignore` excluye `.env*`, `node_modules`, `dist`, datos locales y `.terraform`.

| Variable | Propósito en producción |
| --- | --- |
| `COOKIE_SECURE`, `SESSION_TTL_DAYS`, `SESSION_MAX_DAYS` | Opcionales de sesión por cookie (defaults: `true` en prod, 7 días deslizantes, 30 días máximos) |
| `NATS_SERVERS` | Endpoint(s) de NATS (lista separada por comas) |
| `DATABASE_URL` | Conexión a la base PostgreSQL del servicio (`orders_db`, `products_db` o `auth_db`) |
| `BASE_URL` | URL pública HTTPS del gateway terminada en `/api` para el webhook de PayPal |
| `PAYPAL_BASE_URL` | `https://api-m.paypal.com` en staging/producción |
| `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` | Credenciales de la app de PayPal |
| `FRONTEND_RETURN_URL`, `FRONTEND_CANCEL_URL` | Redirecciones post-pago al frontend |

### 8.3 Migraciones y persistencia

- `orders-ms`, `products-ms` y `auth-ms` ejecutan `prisma migrate deploy` en su `CMD` (los Dockerfiles
  respaldan y restauran el CLI de Prisma alrededor del prune). En ECS conviene moverlo a una task
  one-off para evitar carreras entre tasks.
- Los tres servicios apuntan a una única instancia RDS PostgreSQL con tres bases y usuarios separados
  (misma topología que el PostgreSQL local); ya no hay SQLite ni MongoDB.

### 8.4 Terraform y pendientes AWS

- **Implementado en dev:** `infra/terraform/` con state remoto en S3 (`bootstrap/state`), root
  `environments/dev` y módulo `modules/image-processing` (bucket S3 de uploads, SQS/DLQ, Lambda WebP,
  IAM, CloudWatch Logs/alarmas y SNS opcional). Ver [infra/terraform/README.md](infra/terraform/README.md).
- **Pendiente:** Terraform para ECS/ECR/ALB/RDS/NATS de staging y producción, CI/CD, healthchecks
  `/health`, Secrets Manager/SSM, Service Connect/Nginx y métricas de la app: ver
  [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#destino-aws).

<a id="documentacion"></a>

## 9. 📚 Documentación

| Recurso | Enlace |
| --- | --- |
| Arquitectura y flujos | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Diagrama del entorno (HTML) | [docs/diagrams/development-environment.html](docs/diagrams/development-environment.html) |
| Cómo contribuir y proceso de PR | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Operación e incidentes | [RUNBOOK.md](RUNBOOK.md) |
| Decisiones de arquitectura (ADRs) | [docs/adr/README.md](docs/adr/README.md) |
| Licencia | [LICENSE](LICENSE) — PolyForm Noncommercial 1.0.0 |
| Swagger del gateway | <http://localhost:3000/api/docs> |
| Monitor NATS | <http://localhost:8222> |
