<h1 id="arquitectura" title="Arquitectura — Products Launcher (monorepo NestJS + NATS + Vue 3)">Arquitectura — Products Launcher</h1>

Monorepo **pnpm** con microservicios **NestJS** comunicados por **NATS** y una SPA **Vue 3 + Vite**.
Solo `client-gateway` expone HTTP; el resto consume mensajes NATS y los servicios con datos (auth,
products, orders) persisten en su propia base.

> **Estado:** las apps corren en el **entorno de desarrollo local** y existe infraestructura **AWS dev**
> en Terraform (`infra/terraform/environments/dev`) para el procesamiento de imágenes (S3, SQS, Lambda y
> CloudWatch). Staging y producción con la app en **AWS (ECS + ECR + Terraform)** están **pendientes (a
> futuro)**; ver [sección 8](#destino-aws).

---

<h1 id="entornos" title="Entornos: diagrama del entorno de desarrollo local y nota de producción futura">1. Entornos</h1>

![Diagrama del entorno de desarrollo local de Products Launcher](diagrams/development-environment.png)

> Variantes del diagrama: [PNG tema oscuro](diagrams/development-environment-dark.png) ·
> [HTML autocontenido con tema claro/oscuro](diagrams/development-environment.html).

### Resumen de entornos

| Entorno | Estado | Dónde corre | Cómo se opera |
| --- | --- | --- | --- |
| **Desarrollo local** | Activo | Apps nativas en el host (watch/debug) + NATS y PostgreSQL (3 bases) en Docker + AWS dev de imágenes (S3/SQS/Lambda) | `make infra-up` + `make dev` / `make dev-<app>` / `make frontend-dev`; `make tunnel` para el callback de la Lambda |
| **Staging** | **Pendiente (a futuro)** | AWS ECS + ECR + Terraform | A definir (ver [sección 8](#destino-aws)) |
| **Producción** | **Pendiente (a futuro)** | AWS ECS + ECR + Terraform | A definir (ver [sección 8](#destino-aws)) |

<!-- PENDIENTE (a futuro): entornos staging y producción en AWS con ECS + ECR + Terraform. -->

**Qué muestra el diagrama de desarrollo:**

- **Host (apps nativas con pnpm):** `frontend` (Vue 3 + Vite en `:3010`), `client-gateway` (`:3000`)
  y los microservicios NATS `auth-ms`, `products-ms`, `orders-ms` y `payments-ms` (sin HTTP propio).
  Auth, products y orders usan PostgreSQL con IDs UUID v7.
- **Docker (`docker-compose.dev.yaml`, solo infraestructura):** NATS (`:4222` / monitor `:8222`) y
  PostgreSQL (`:5432`, una instancia con `orders_db`, `products_db` y `auth_db`, un usuario por base).
- **AWS dev (Terraform):** bucket S3 de uploads (`users/*`), cola SQS + DLQ, Lambda de procesamiento
  WebP y CloudWatch (logs, métricas y alarmas). La Lambda avisa al gateway local mediante el túnel de
  Cloudflare (`make tunnel`); ver [3.5 Avatares e imágenes](#3.5-avatares-e-imagenes).
- **Flujo principal:** el browser entra al frontend, Vite proxea `/api` al gateway y este habla con todos
  los microservicios (incluido `payments-ms`) por NATS; `payments-ms` llama a la API sandbox de PayPal
  y PayPal le envía el webhook a través del gateway.

### 1.1 Puertos y URLs locales

| Recurso | Valor por defecto |
| --- | --- |
| Frontend (Vite dev) | `http://localhost:3010` (proxy `/api` → `http://localhost:3000`) |
| `client-gateway` | `http://localhost:3000` · Swagger `/api/docs` (incluye Payments) |
| `payments-ms` | Sin HTTP (solo NATS); su API se consume vía `/api/payments` del gateway |
| NATS | `nats://localhost:4222` · monitor `http://localhost:8222` |
| PostgreSQL (1 instancia) | `localhost:5432` · `orders_db`/`orders_app`, `products_db`/`products_app`, `auth_db`/`auth_app` |

### 1.2 Nota de producción (pendiente / a futuro)

> **Producción todavía no está implementada.** No hay `docker-compose.prod.yaml` ni
> `.env.production.example` en el repo; los `Dockerfile.prod` se conservan como artefactos para construir
> imágenes que se publicarán en **ECR** y correrán en **ECS** con **Terraform** (staging/producción).
> El detalle del modelo objetivo y los pendientes está en la [sección 8](#destino-aws).

---

<h1 id="aplicaciones" title="Aplicaciones y componentes: apps, librerías compartidas y responsabilidades">2. Aplicaciones y componentes</h1>

### Aplicaciones

| Ruta | Rol | Transporte / HTTP | Persistencia | Swagger |
| --- | --- | --- | --- | --- |
| `apps/client-gateway` | BFF/API REST `/api`; valida la sesión de la cookie `HttpOnly` delegando en `auth-ms` (`SessionAuthGuard` → `auth.verify.user`), aplica `RolesGuard`/`CsrfGuard`, adjunta `user` y mapea `RpcException` a HTTP con `RpcCustomExceptionFilter` | HTTP `:3000` (`PORT`) | — | `/api/docs` |
| `apps/auth-ms` | Registro/login, setup del primer usuario, sesiones opacas en `users` + `sessions` (hash SHA-256, TTL deslizante 7 días, máximo 30) y avatares (presigned, confirm, callback interno y reconciliación) | Solo NATS (+ S3 para avatares) | PostgreSQL + Prisma (`@prisma/auth-client`, tablas `users` y `sessions`, `email` único; campos de avatar en `users`) | — |
| `apps/products-ms` | CRUD de productos y validación de disponibilidad/stock para órdenes (sin auto-seed) | Solo NATS | PostgreSQL + Prisma (`@prisma/products-client`, tabla `Product`) | — |
| `apps/orders-ms` | Creación/gestión de órdenes, ítems y `PaidOrder`; escucha eventos de pago | Solo NATS (+ evento) | PostgreSQL + Prisma (`@prisma/orders-client`) | — |
| `apps/payments-ms` | Microservicio NATS: crea órdenes en PayPal, captura pagos, procesa el webhook y CRUD de webhooks; expone su API a través del gateway | Solo NATS | — | — (Swagger en el gateway) |
| `frontend` | SPA Vue 3 + TanStack Query + Pinia + Vue Router; clientes axios en `src/api`; sesión con cookie `HttpOnly` (sin token en `localStorage`) y header CSRF automático; perfil con foto/avatar y captura por cámara | Vite `:3010` dev; imagen `nginx:alpine` `:80` (futuro ECS) | — | — |

### Librerías compartidas

| Ruta | Alias | Responsabilidad |
| --- | --- | --- |
| `libs/common` | `@app/common` | `Services` enum, DTOs, enums (`OrderStatus`), `RpcCustomExceptionFilter` |
| `libs/config` | `@app/config` | Validación base con Joi de `PORT` y `NATS_SERVERS`; expone `envs` |
| `libs/nats` | `@app/nats` | `NatsModule`: `ClientsModule` con `Services.NATS_SERVICE` usando `envs.natsServers` |

Cada app importa `NatsModule` en su módulo de transporte e inyecta el cliente con
`@Inject(Services.NATS_SERVICE)` (`payments-ms` usa `src/transport/`, las demás `src/modules/transports/`).
La configuración se valida al arrancar con Joi en `apps/<app>/src/config/envs.config.ts`: si falta una
variable requerida, el proceso falla.

---

<h1 id="comunicacion" title="Comunicación y flujos: patrones NATS, compra, autenticación y contratos HTTP">3. Comunicación y flujos</h1>

### 3.1 Patrones NATS

Los patrones no son uniformes entre servicios (importante al agregar mensajes nuevos):

| Servicio | Patrones |
| --- | --- |
| `auth-ms` | `authRegister`, `auth.setup`, `auth.hasSystemUser`, `auth.login.user`, `auth.verify.user` (el token de sesión viaja como string); avatares: `avatars.presign`, `avatars.confirm`, `avatars.processed`, `avatars.refresh` |
| `products-ms` | Objetos `{ cmd: 'create' \| 'findAll' \| 'findOne' \| 'update' \| 'remove' \| 'validateProducts' }` |
| `orders-ms` | `'create'`, `'findAll'`, `'findOne'`, `'changeStatus'`; evento `@EventPattern('payment.created')` |
| `payments-ms` | Mensajes `'create.order'` (para `orders-ms`), `'payments.createOrder'`, `'payments.captureOrder'`, `'payments.paymentNotification'`, `'payments.createWebhook'`, `'payments.getWebhooks'`, `'payments.deleteWebhook'` (para el gateway); emite `'payment.created'` hacia `orders-ms` |

`NATS_SERVERS` admite una lista separada por comas (`nats://host1:4222,nats://host2:4222`); se convierte en array al validar.

### 3.2 Flujo de compra

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser (SPA)
    participant G as client-gateway
    participant O as orders-ms
    participant P as products-ms
    participant Y as payments-ms
    participant PP as PayPal
    participant N as NATS

    B->>G: POST /api/orders (sesión CUSTOMER)
    G->>N: NATS create (orders-ms)
    O->>N: NATS {cmd: validateProducts}
    N->>P: validateProducts
    P-->>O: productos válidos
    O-->>G: orden PENDING
    G-->>B: orden PENDING
    B->>G: POST /api/payments/create-order (sesión CUSTOMER)
    G->>N: NATS payments.createOrder (payments-ms)
    Y->>PP: crea orden de pago
    Y-->>G: url de pago
    G-->>B: { url }
    B->>PP: usuario paga en PayPal
    PP->>G: POST /api/payments/payment-notification (webhook, @Public)
    G->>N: NATS payments.paymentNotification
    Y->>N: emite payment.created
    N->>O: @EventPattern('payment.created')
    O->>O: marca orden PAID/paid y crea PaidOrder
    PP-->>B: redirige a FRONTEND_RETURN_URL
    B->>G: GET /api/payments/complete-order?token=... (@Public)
    G->>N: NATS payments.captureOrder
    Y->>PP: captura pago
    Y-->>G: datos del pago
    G-->>B: datos del pago
```

- Todo el tráfico HTTP del browser (incluidos los pagos) pasa por `client-gateway`; `payments-ms` es solo NATS.
- `POST /api/orders` y `POST /api/payments/create-order` requieren sesión con rol `CUSTOMER`; los
  webhooks (`/api/payments/webhooks`) requieren `ADMIN`; `complete-order` y `payment-notification` son
  `@Public()` (el retorno de PayPal y el webhook no siempre llevan token).
- El webhook de PayPal requiere una URL pública HTTPS del gateway terminada en `/api` (`BASE_URL`; en
  local suele usarse ngrok apuntando al puerto `3000`).
- Las redirecciones post-pago usan `FRONTEND_RETURN_URL` y `FRONTEND_CANCEL_URL`.

### 3.3 Autenticación y setup inicial

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant FE as SPA Vue
    participant G as client-gateway
    participant A as auth-ms

    B->>G: POST /api/auth/login
    G->>A: NATS auth.login.user
    A-->>G: { user, sessionToken } (hash en sessions)
    G-->>B: Set-Cookie session (HttpOnly) + { user }
    B->>G: request protegida (cookie session + X-CSRF-Token si muta)
    G->>A: NATS auth.verify.user(sessionToken)
    A-->>G: usuario/rol fresco
    G->>G: adjunta user y continúa
```

Si no existe un usuario de sistema, la SPA consulta `GET /api/auth/has-system-user` y el router
fuerza `/setup`; `POST /api/auth/setup` crea el primer usuario.

### 3.4 Superficie HTTP

| Servicio | Endpoints principales |
| --- | --- |
| `client-gateway` (`/api`) | `auth`: `POST /auth/register`, `POST /auth/login`, `GET /auth/has-system-user`, `POST /auth/setup`, `POST /auth/logout` · `products`: `POST/GET /products`, `GET/PATCH/DELETE /products/:id` (sesión) · `orders`: `POST /orders` (sesión `CUSTOMER`), `GET /orders`, `GET /orders/status/:status`, `GET/PATCH /orders/:id` (sesión) · `payments`: `POST /payments/create-order` (sesión `CUSTOMER`), `GET /payments/complete-order` (`@Public`), `POST /payments/payment-notification` (webhook PayPal, `@Public`), `POST/GET /payments/webhooks` y `DELETE /payments/webhooks/:id` (sesión `ADMIN`) · `avatars`: `POST /users/me/avatar/presigned`, `POST /users/me/avatar/confirm`, `POST /users/me/avatar/refresh` (sesión + CSRF), `PATCH /internal/avatars/:avatarId/processed` (interno con `X-Internal-Api-Key`) · Swagger en `/api/docs` |

Los microservicios `auth-ms`, `products-ms`, `orders-ms` y `payments-ms` no exponen HTTP: solo consumen NATS.

### 3.5 Avatares e imágenes (S3 + SQS + Lambda)

El bucket `afperdomocorp-products-launcher-dev-uploads` (Terraform dev) usa prefijos por tipo de
asset: `users/*` para avatares y `products/*` reservado para fotos de productos. La lectura pública se
limita a `users/*`; la escritura entra por URLs prefirmadas o por la Lambda. Ver
[ADR 0013](adr/0013-avatares-s3-lambda-webp.md).

```mermaid
sequenceDiagram
    autonumber
    participant FE as SPA Vue (/profile)
    participant G as client-gateway
    participant A as auth-ms
    participant S3 as S3 users/*
    participant Q as SQS + DLQ
    participant L as Lambda (sharp)
    participant CW as CloudWatch

    FE->>G: POST /api/users/me/avatar/presigned (sesión + CSRF)
    G->>A: NATS avatars.presign
    A->>A: valida JPG/PNG/WEBP y content-type; genera avatarId UUID v7
    A-->>FE: { avatarId, fileKey, uploadUrl } (PUT firmado 15 min)
    FE->>S3: PUT directo (sin cookies) original
    S3->>Q: ObjectCreated users/*-original.*
    FE->>G: POST /api/users/me/avatar/confirm
    G->>A: NATS avatars.confirm
    A->>S3: HeadObject original (existe, ≤ 5 MB, tipo)
    A->>A: users.avatarStatus = PROCESSING (guarda originalKey)
    Q->>L: trigger (batch_size=1)
    L->>S3: GET original → sharp → PUT users/{userId}/img-{avatarId}-avatar.webp
    L->>CW: logs/métricas; errores → reintentos SQS → DLQ
    L->>G: PATCH /api/internal/avatars/{avatarId}/processed (X-Internal-Api-Key, túnel en dev)
    G->>A: NATS avatars.processed
    A->>A: valida avatarKey; avatarStatus = READY; borra avatar anterior
    FE->>G: GET /api/auth/me (polling cada 2 s, timeout 30 s)
    FE->>G: POST /api/users/me/avatar/refresh si venció el timeout
    G->>A: NATS avatars.refresh
    A->>S3: HeadObject avatar.webp → si existe, marca READY
```

- **Validaciones:** JPG/PNG/WEBP con `Content-Type` coherente, archivo no vacío y ≤ 5 MB. El frontend
  valida antes de pedir la URL y el gateway/auth-ms validan DTOs y `HeadObject`. La cámara captura un
  JPEG 512×512 en el navegador y sigue el mismo flujo.
- **Variante única:** un solo `avatar.webp` de 256×256 (`fit: cover`, `.rotate()`, calidad 80). A
  diferencia de Bodegatech, que genera `thumb` 200px y `medium` 800px para productos, un avatar se
  muestra a 28–72px y no necesita dos variantes.
- **Estados (`users.avatar_status`):** `NULL` (sin foto), `PROCESSING` (original confirmado, esperando
  WebP) y `READY`. La API devuelve `avatarUrl` (pública) y `avatarStatus`, nunca las keys internas.
- **Permisos:** `presigned`, `confirm` y `refresh` requieren cookie de sesión `HttpOnly` y `X-CSRF-Token`
  en las mutaciones; cualquier usuario autenticado opera solo sobre su propio `userId` tomado de la
  sesión. El callback `PATCH /api/internal/avatars/{avatarId}/processed` está marcado `@Public()`
  (saltea sesión, roles y CSRF porque lo llama la Lambda) y exige `X-Internal-Api-Key` validada en
  tiempo constante por `InternalApiKeyGuard`.
- **Carrera callback/confirm:** si la Lambda termina antes del `confirm`, el callback se ignora porque
  el `avatarId` aún no está guardado; el `confirm` verifica con `HeadObject` si el WebP ya existe y lo
  marca `READY` en el acto.
- **Callback perdido / túnel caído:** la Lambda igual genera el WebP en S3, pero el avatar queda
  `PROCESSING`; el frontend muestra el aviso a los 30 s y el botón **Actualizar estado** llama a
  `POST /api/users/me/avatar/refresh`, que reconcilia contra S3 y marca `READY` si el archivo existe.
  En dev el `visibility_timeout` de SQS es 90 s y, si el problema persiste, se puede subir otra foto.
- **Dev local:** la Lambda en AWS necesita una URL pública para el callback. `make tunnel` abre
  `cloudflared` hacia `http://localhost:3000` e imprime las instrucciones: pegar la URL en
  `backend_api_url` de `infra/terraform/environments/dev/terraform.tfvars` (sin `/api`) y correr
  `make tf-plan-dev && make tf-apply-dev`. Si la URL cambia, repetir. El bucket CORS permite el origen
  `http://localhost:3010`.
- **Operación:** logs en `/aws/lambda/products-launcher-dev-image-processor` (retención 14 días),
  métricas custom `ProductsLauncher/ImageProcessing` (`ImageProcessingSuccess`/`ImageProcessingError`),
  4 alarmas CloudWatch (DLQ, errores de Lambda, duración p95 y backlog) y topic SNS opcional
  (`alarm_emails`, vacío en dev). No hay dashboard de CloudWatch propio; el detalle operativo está en
  [`RUNBOOK.md`](../RUNBOOK.md).

---

<h1 id="configuracion" title="Configuración y variables de entorno: contrato Joi, .env local y resolución por entorno">4. Configuración y variables de entorno</h1>

### 4.1 Contrato de variables

Cada app valida sus variables con Joi al importar `envs.config.ts`. Las apps cargan `.env` de la raíz con
`dotenv/config` (no sobreescribe variables ya presentes en `process.env`).

| App | Variables requeridas por su schema | Notas |
| --- | --- | --- |
| `client-gateway` | `PORT`, `NATS_SERVERS`, `INTERNAL_API_KEY`; opcionales `SESSION_COOKIE_NAME`, `COOKIE_SECURE`, `SESSION_COOKIE_MAX_AGE_DAYS` | `PORT` es el puerto HTTP; cookie `Secure` por defecto en producción; `INTERNAL_API_KEY` protege el callback interno de la Lambda |
| `auth-ms` | `PORT`, `NATS_SERVERS`, `DATABASE_URL`, `AWS_REGION`, `AWS_S3_BUCKET_NAME`, `AWS_S3_PUBLIC_URL`; opcionales `SESSION_TTL_DAYS` (7), `SESSION_MAX_DAYS` (30), `AWS_S3_PRESIGNED_EXPIRATION` (15 min) | `DATABASE_URL` = PostgreSQL (`auth_db`); credenciales AWS por cadena por defecto del SDK (en local exportar `aws configure export-credentials`) |
| `products-ms` | `PORT`, `DATABASE_URL`, `NATS_SERVERS` | `DATABASE_URL` = PostgreSQL (`products_db`) |
| `orders-ms` | `PORT`, `DATABASE_URL`, `NATS_SERVERS` | `DATABASE_URL` = PostgreSQL (`orders_db`) |
| `payments-ms` | `PORT`, `NATS_SERVERS`, `BASE_URL`, `FRONTEND_RETURN_URL`, `FRONTEND_CANCEL_URL`, `PAYPAL_BASE_URL`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` | `BASE_URL` debe ser la URL pública HTTPS del gateway terminada en `/api` para el webhook |
| `frontend` | `VITE_API_TARGET` (solo dev config) | Vite lee `frontend/.env`; el frontend usa siempre `/api` del gateway |

- `PORT` es exigido por Joi en los microservicios aunque no escuchen HTTP (solo el gateway hace
  `listen`; auth/products/orders/payments usan transporte NATS). `libs/config` valida `PORT` y
  `NATS_SERVERS` en cualquier proceso que importe `@app/config` (por ejemplo `NatsModule`).
- Las variables `VITE_*` son **build-time**: Vite las embebe en el bundle al compilar el frontend. Ya no
  hay URL de pagos build-time (`VITE_PAYMENTS_URL` se eliminó): todo pasa por `/api`.
- En `.env.example` las credenciales manuales y los valores del bucket están **vacíos** a propósito
  (`PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `AWS_S3_BUCKET_NAME`, `AWS_S3_PUBLIC_URL`,
  `INTERNAL_API_KEY`). En dev los scripts `start:dev:auth-ms` y `start:dev:client-gateway` fijan
  defaults locales para las variables de avatar; se pueden sobreescribir exportándolas en la shell.
  `make env-dev` copia `.env.example` → `.env` y `frontend/.env.example` → `frontend/.env` sin
  sobrescribir.

### 4.2 Cómo se resuelven por entorno

| Contexto | Quién aporta URLs, puertos y secretos | `.env` raíz |
| --- | --- | --- |
| **Desarrollo local** (activo) | Los scripts de `package.json` y el `Makefile` fijan por defecto `PORT` y `DATABASE_URL` locales (auth/orders/products) apuntando a `localhost`; se pueden sobreescribir exportando la variable en la shell. `docker-compose.dev.yaml` solo define infraestructura con credenciales fijas de dev | Aporta `NATS_SERVERS=nats://localhost:4222` y config PayPal (`BASE_URL`, etc.); las variables de sesión son opcionales con defaults |
| **AWS ECS** (futuro) | Variables de entorno y `secrets` por *task definition*, inyectadas por Terraform; endpoint de RDS PostgreSQL/NATS y Service Connect/Cloud Map | No existe `.env` en la imagen (ver `.dockerignore`) |

Motivo del diseño: un único `.env` raíz no puede servir a todos los servicios porque variables como
`DATABASE_URL` o `PORT` toman valores distintos por servicio. Por eso los valores locales por servicio
viven en los scripts/Makefile y, en AWS, cada task definition inyectará los suyos.

---

<h1 id="desarrollo" title="Desarrollo local: setup, comandos Makefile, scripts y resolución de problemas">5. Desarrollo local</h1>

### 5.1 Setup y día a día

```sh
# Primera vez
make setup                      # .env + frontend/.env + pnpm install + prisma generate
make infra-up                   # NATS y PostgreSQL (3 bases) en Docker
make db-migrate-deploy          # aplica migraciones de orders-ms, products-ms y auth-ms

# Día a día (elegí una opción)
make dev-client-gateway         # un servicio en watch (en otra terminal: make frontend-dev)
make dev                        # los 5 microservicios + frontend en paralelo
make frontend-dev               # Vite en :3010
pnpm dev                        # equivalente con script raíz (acepta servicios/aliases)
pnpm dev gateway auth-ms web    # solo algunos (aliases: gateway, auth, products, orders, payments, web)
make dev-auth-ms                # auth-ms | dev-orders-ms | dev-payments-ms | dev-products-ms

# Infraestructura
make infra-ps
make infra-logs SERVICE=nats-server
make infra-down                 # conserva volúmenes; infra-down-v los borra (borra datos)
```

### 5.2 `scripts/dev.mjs` y `pnpm dev`

`scripts/dev.mjs` es un lanzador Node sin dependencias que ejecuta en paralelo los scripts de `package.json`
(`start:dev:*` y `frontend:dev`) cuando se corre `pnpm dev` o `make dev`:

- Sin argumentos levanta todos los servicios y el frontend; con argumentos levanta solo los indicados
  (valida nombres desconocidos, traduce aliases y deduplica).
- Prefija y colorea cada línea de log con `[servicio]`; propaga `SIGINT`/`SIGTERM` a los hijos y los
  termina con `SIGKILL` si no salen en 3 segundos.
- Si un proceso falla, corta el resto y devuelve ese código de salida.
- **No levanta infraestructura**: requiere `make infra-up` / `pnpm infra:up` antes.

### 5.3 Referencia de `Makefile`

| Grupo | Targets principales |
| --- | --- |
| Entorno | `help`, `env-dev`, `install`, `setup` |
| Infra Docker | `infra-up`, `infra-down`, `infra-down-v`, `infra-ps`, `infra-logs` |
| Apps | `dev`, `dev-auth-ms`, `dev-client-gateway`, `dev-orders-ms`, `dev-payments-ms`, `dev-products-ms`, `frontend-dev`, `frontend-preview` |
| Builds | `build`, `build-all`, `build-auth-ms`, `build-client-gateway`, `build-orders-ms`, `build-payments-ms`, `build-products-ms`, `frontend-build` |
| Calidad | `lint`, `format`, `frontend-lint`, `frontend-format`, `test`, `test-watch`, `test-cov`, `test-file` |
| Prisma | `db-migrate-deploy`, `prisma-generate`, `prisma-generate-orders-ms`, `prisma-generate-products-ms`, `prisma-generate-auth-ms`, `db-orders-*`, `db-products-*`, `db-auth-*` (migrate dev/deploy/status/reset/studio) |
| Terraform (AWS dev) | `tf-fmt`, `tf-fmt-check`, `tf-validate`, `tf-bootstrap-plan`, `tf-bootstrap-apply`, `tf-init-dev`, `tf-plan-dev`, `tf-apply-dev`, `tf-output-dev`, `tf-destroy-dev` |
| Túnel local | `tunnel` — abre `cloudflared` hacia `http://localhost:3000` para el callback de la Lambda e imprime dónde pegar la URL |
| Limpieza | `clean`, `clean-deps`, `clean-all` |

`make help` lista todos con su descripción. Variables sobreescribibles: `SERVICE`, `PNPM`,
`DOCKER_COMPOSE`, `ORDERS_DATABASE_URL`, `PRODUCTS_DATABASE_URL`, `AUTH_DATABASE_URL`, `TF` y
`CLOUDFLARED`/`GATEWAY_PORT` para el túnel.

### 5.4 Notas rápidas

- `make setup` no levanta infraestructura; los pasos de infra están separados para poder correr sin Docker
  si ya tenés los servicios.
- Los targets `make db-*` usan `ORDERS_DATABASE_URL` / `PRODUCTS_DATABASE_URL` / `AUTH_DATABASE_URL` con
  defaults locales; se pueden sobreescribir por línea de comandos.
- `make infra-down` conserva volúmenes; `make infra-down-v` borra los datos locales. Los puertos del compose
  son configurables por variables (`NATS_PORT`, `NATS_MONITOR_PORT`, `PG_PORT`). Las bases y usuarios se
  crean solo al inicializar un volumen vacío con `docker/postgres/init/01-databases.sql`.
- Los clientes Prisma se regeneran con `make prisma-generate` (o `pnpm prisma:generate`) tras un install
  limpio o cambio de schema; los tres microservicios usan Prisma.
- Para Docker solo hay imágenes de producción (`Dockerfile.prod`): no existe `Dockerfile.dev` ni compose
  con las apps. El contexto de build es la **raíz** del repo (ver [sección 7](#contenedores)).

---

<h1 id="datos" title="Datos y persistencia: PostgreSQL, Prisma, UUID v7 y migraciones">6. Datos y persistencia</h1>

Un único motor PostgreSQL con **una base lógica por microservicio** y un usuario con permisos solo sobre
su base. En local es un contenedor `db-pg`; en AWS (futuro) será una sola instancia RDS PostgreSQL.

- **Documentación de datos:** detalle de tablas, constraints y reglas por base en
  [`docs/databases/`](databases/README.md), y modelo entidad-relación de las tres bases en
  [`docs/DATABASE_MER.md`](DATABASE_MER.md) (diagrama en `docs/diagrams/database-mer.html` y `.png`).

| Servicio | Base / usuario local | Acceso / ORM | Entidades |
| --- | --- | --- | --- |
| `auth-ms` | `auth_db` / `auth_app` (`postgresql://auth_app:123456@localhost:5432/auth_db?schema=public`) | Prisma `@prisma/auth-client` | `User` (`users`, `email` único) |
| `orders-ms` | `orders_db` / `orders_app` (`postgresql://orders_app:123456@localhost:5432/orders_db?schema=public`) | Prisma `@prisma/orders-client` | `Order`, `OrderItem`, `PaidOrder` |
| `products-ms` | `products_db` / `products_app` (`postgresql://products_app:123456@localhost:5432/products_db?schema=public`) | Prisma `@prisma/products-client` | `Product` |

- **IDs UUID v7:** todas las entidades usan `String @id @default(uuid(7)) @db.Uuid` (tipo nativo `uuid` de
  PostgreSQL, generado por Prisma en el cliente). `OrderItem.productId` y `Order.userId` son UUID string
  (referencias lógicas cross-service, sin FK entre bases). La API expone `id`/`productId` como UUID y los
  DTOs/`ParseUUIDPipe` validan versión 7.
- **Prisma – clientes custom:** los clientes se generan en rutas no estándar
  (`node_modules/@prisma/products-client`, `node_modules/@prisma/orders-client`,
  `node_modules/@prisma/auth-client`) definidas por `generator client.output`; importar desde esos
  paquetes, no desde `@prisma/client`. `pnpm prisma:generate` genera los tres.
- **Migraciones:** cada servicio tiene una migración baseline en `prisma/migrations`
  (`provider = "postgresql"`). En desarrollo local se aplican con `make db-migrate-deploy` (o
  `make db-<servicio>-migrate-deploy`); en las imágenes `Dockerfile.prod` los tres servicios respaldan y
  restauran el CLI de Prisma alrededor de `pnpm prune --prod` para ejecutar `prisma migrate deploy` en
  runtime (no quitar ese hack sin reemplazar la estrategia).
- **Rollback:** Prisma no genera migraciones `down`. Se usa forward-fix (una nueva migración que revierte
  el cambio) o `make db-<servicio>-migrate-reset` en local (destructivo).
- **Sin seeds:** `products-ms` ya no hace auto-seed; `orders-ms` y `auth-ms` tampoco tienen datos semilla.
  Las bases arrancan vacías; el primer admin se crea por `POST /api/auth/setup` y los datos fake se cargan
  manualmente con SQL o scripts.
- **Imágenes:** los tres clientes Prisma se generan con
  `binaryTargets = ["native", "linux-musl-openssl-3.0.x"]` (Alpine).

---

<h1 id="contenedores" title="Contenedores y artefactos: Docker Compose de infraestructura, Dockerfile.prod y .dockerignore">7. Contenedores y artefactos</h1>

- **`docker-compose.dev.yaml` contiene solo infraestructura** para desarrollo: NATS y PostgreSQL (una
  instancia con `orders_db`, `products_db` y `auth_db` creadas por `docker/postgres/init/01-databases.sql`),
  con healthchecks, volúmenes persistentes, puertos configurables y credenciales fijas de desarrollo.
  Las apps corren nativas en el host (el diagrama de la [sección 1](#entornos) muestra la topología).
- **Solo hay `Dockerfile.prod` por servicio** (`apps/<app>/Dockerfile.prod`, `frontend/Dockerfile.prod`);
  se eliminaron los `Dockerfile.dev` y el compose de apps/producción. Son multi-stage
  (`node:20.14.0-alpine3.20`, pnpm `10.30.3`), compilan Nest (`pnpm build:<app>`) o Vite (`pnpm build`) y
  dejan una imagen final liviana (`USER node` en backends, `nginx:alpine` en frontend).
- **Contexto de build siempre la raíz del repo.** Ejemplos:

  ```sh
  docker build -f apps/auth-ms/Dockerfile.prod -t auth-ms .
  docker build -f frontend/Dockerfile.prod -t frontend .
  ```

  El fallback `cd <app> && docker build .` no funciona porque los Dockerfiles copian archivos del workspace.
- **`.dockerignore` raíz** excluye `.env*`, `node_modules`, `dist`, `coverage`, datos locales (`*.db`,
  `apps/products-ms/data`, etc.) y `.terraform`, para no filtrar secretos/datos al build context ni a capas
  de imagen.
- **Frontend prod:** `frontend/Dockerfile.prod` no requiere variables de build para pagos; Nginx sirve
  la SPA, cachea assets con hash y proxea `/api/` a `http://client-gateway:3000`.

---

<h1 id="destino-aws" title="Destino AWS (pendiente / futuro): ECS + ECR + Terraform, configuración y riesgos">8. Destino AWS: ECS + ECR + Terraform (staging/producción)</h1>

<!-- PENDIENTE (a futuro): implementar Terraform/CI-CD y entornos staging y producción en AWS. -->

> **Futuro — aún no implementado en este repositorio.** Esta sección fija el modelo objetivo y las
> implicancias que el código actual ya debe respetar.

### 8.1 Modelo objetivo

```mermaid
flowchart TB
    Users[Usuarios] --> ALB[ALB público / HTTPS]
    ALB -->|/| FENginx[ECS: frontend Nginx]
    ALB -->|/api| GW[ECS: client-gateway]
    FENginx -.->|/api Service Connect| GW
    PAYPAL[PayPal API / webhook] -->|webhook HTTPS| ALB
    subgraph Privado[Subredes privadas]
        GW
        AUTH[auth-ms]
        PROD[products-ms]
        ORD[orders-ms]
        PAYAPI[payments-ms]
        NATS[NATS en ECS<br/>Service Connect / Cloud Map]
        RDS[(RDS PostgreSQL<br/>1 instancia · 3 bases)]
    end
    GW --> NATS
    AUTH --> NATS
    PROD --> NATS
    ORD --> NATS
    PAYAPI --> NATS
    AUTH --> RDS
    ORD --> RDS
    PROD --> RDS
    ECR[ECR: una imagen por servicio] -.-> GW & AUTH & PROD & ORD & PAYAPI & FENginx
```

- **ECR:** un repositorio por servicio (gateway, auth, products, orders, payments, frontend), tags
  inmutables (idealmente SHA de git). CI construye una vez y Terraform/ECS referencia la imagen; staging y
  prod deberían usar la misma imagen promovida cuando sea posible, variando solo variables/secrets.
- **ECS (Fargate o EC2, a decidir):** task definition + service por componente. Solo `frontend` y
  `client-gateway` necesitan exposición HTTP/ALB; `auth-ms`, `products-ms`, `orders-ms` y `payments-ms`
  no hacen `listen` HTTP (solo NATS), por lo que no requieren target group ni puerto publicado.
- **Terraform:** red/VPC, ALB, ECR, ECS, IAM, security groups, Service Connect/Cloud Map,
  Secrets Manager/SSM, RDS PostgreSQL (1 instancia con 3 bases), DNS/TLS y alarmas. Entornos separados (staging/prod) con estado remoto y
  módulos compartidos. No hay código Terraform en el repo todavía.
- **CI/CD objetivo:** build de `Dockerfile.prod` → push a ECR con tag inmutable → plan/apply de Terraform
  → despliegue ECS. Staging podría promoverse luego a prod con la misma imagen.

### 8.2 Configuración y secretos en ECS

- Nada de `.env` dentro de imágenes: las task definitions inyectan `environment` y `secrets` (Secrets
  Manager/SSM) para `DATABASE_URL`, `PAYPAL_CLIENT_ID/SECRET`, etc.
- `NATS_SERVERS` y URLs de bases pasan a apuntar a los endpoints gestionados/Service Connect (siguen siendo
  variables; el código no hardcodea hosts).
- `BASE_URL` de `payments-ms` debe ser la URL pública HTTPS del gateway terminada en `/api` (para el
  webhook de PayPal); `FRONTEND_RETURN_URL`/`FRONTEND_CANCEL_URL` apuntan al dominio del frontend.
- El frontend no necesita variables de entorno de pagos: usa `/api/payments/...` del gateway.
- `frontend/nginx.conf` apunta a `http://client-gateway:3000`. En ECS debe resolverse vía
  **Service Connect/Cloud Map** con nombre `client-gateway` (proxy estable) o moverse el ruteo `/api` al
  ALB. Nginx resuelve DNS al iniciar; evitar depender de IPs de tasks.

### 8.3 Riesgos y pendientes antes de producción AWS

| Tema | Estado actual | Acción futura |
| --- | --- | --- |
| Terraform / CI-CD | Existe Terraform **solo para dev de imágenes** (`infra/terraform`: state remoto S3, bucket, SQS/DLQ, Lambda, CloudWatch); no hay Terraform de ECS/ECR/RDS ni CI/CD | Crear módulos Terraform (red, ALB, ECR, ECS, IAM, secretos, DBs), root `prod` y workflow de build/push a ECR |
| Healthchecks ALB/ECS | No existen endpoints `/health` en el gateway | Agregar endpoint de salud HTTP y configurar `healthCheck` de ALB y ECS |
| Migraciones (3 servicios) | El `CMD` de orders/auth/products ejecuta `prisma migrate deploy` al arrancar cada task | Mover a una task one-off en el pipeline de deploy para evitar carreras con múltiples tasks |
| RDS PostgreSQL | En dev, un contenedor con 3 bases; en AWS, pendiente | Una instancia RDS PostgreSQL (Single-AZ para lab) con `orders_db`, `products_db` y `auth_db` y 3 usuarios; privada, SG solo desde ECS. Al terminar el lab, snapshot y borrar (detener RDS se reinicia a los 7 días) |
| NATS | Contenedor en `docker-compose.dev.yaml` | Definir NATS gestionado/en ECS con Service Connect o reemplazo por SNS/SQS (implica cambiar patrones NATS) |
| Observabilidad | `Logger` de Nest a stdout/stderr; en dev de imágenes hay log group, métricas y alarmas CloudWatch/SNS sin dashboard propio | Enviar logs de la app a CloudWatch Logs; agregar métricas/trazas y dashboard si se requiere |
| Secretos | `.env` local (nunca en imágenes) | Secrets Manager/SSM + IAM least privilege; `.dockerignore` ya bloquea `.env*` en builds |
| Frontend build-time | `VITE_*` embebidas | Definir estrategia por entorno (build por ambiente o config runtime) |

---

<h1 id="decisiones" title="Decisiones de arquitectura y convenciones del código del monorepo">9. Decisiones y convenciones</h1>

### 9.1 Decisiones de arquitectura

| Decisión | Motivo | Implicancia |
| --- | --- | --- |
| Desarrollo híbrido: apps nativas + infra en Docker | Hot reload, debug y tests rápidos sin instalar DBs/broker | `docker-compose.dev.yaml` solo levanta NATS y PostgreSQL (3 bases) |
| Valores locales en scripts/Makefile y secretos en `.env` | Un único `.env` no puede dar `DATABASE_URL`/`PORT` distintos por servicio | Al migrar a ECS, cada task definition inyecta sus variables/secrets |
| NATS como bus entre gateway y microservicios | Desacople y mensajería ligera; solo dos servicios exponen HTTP | Los patrones NATS no son uniformes; documentarlos al agregar mensajes |
| PostgreSQL único con una base por servicio + Prisma en los 3 | Un solo motor que operar (local y RDS), constraints/transacciones reales, menos superficie que SQLite+Mongo | Una instancia con 3 bases/usuarios; `pnpm prisma:generate` genera orders, products y auth |
| UUID v7 en todos los IDs | No enumerable, generable sin secuencia, ordenable por tiempo y con buena localidad de índices | IDs `uuid` nativos; `productId`/`userId` cross-service como UUID string; rompe contratos que asumían `number` |
| Todo el tráfico HTTP pasa por `client-gateway`; `payments-ms` es solo NATS | Un solo ingress público, auth centralizada y sin URL de pagos build-time; el webhook de PayPal entra por el gateway (`@Public`) y se reenvía por NATS | `BASE_URL` apunta al gateway; `payments-ms` queda privado en AWS y no requiere dominio propio |
| Imágenes multi-stage `Dockerfile.prod` con build desde la raíz | Artefactos reproducibles para ECR/ECS; `.dockerignore` evita secretos/datos | No construir con `cd <app> && docker build .`; el contexto es el monorepo |

### 9.2 Convenciones de código

- Aliases TS: `@app/*` → `libs/*/src`; dentro de cada app se usa `src/...` (baseUrl de `tsconfig.app.json`);
  entre archivos del mismo módulo, relativo `./...`.
- Prettier: comillas simples, trailing commas `all`, LF. ESLint raíz con `@typescript-eslint/recommended` +
  prettier; `any` permitido y chequeos estrictos desactivados. Imports agrupados con línea en blanco
  (externos, `src/...`/`@app/...`, relativos).
- Microservicios: lanzan `new RpcException({ statusCode: HttpStatus.X, message })`; el gateway reenvía con
  `RpcException` y `RpcCustomExceptionFilter` mapea a HTTP. Logging con `new Logger('<Clase>')`.
- `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` en todos los `main.ts`; DTOs con
  `class-validator` y `class-transformer` (`@Type(() => Number)` para números que llegan como string).
- Servicios Prisma: extienden `PrismaClient`, implementan `onModuleInit` con `$connect()` e importan
  `PrismaClient` desde `@prisma/products-client` / `@prisma/orders-client` / `@prisma/auth-client`
  (no `@prisma/client`).
- DTOs/params de IDs usan UUID v7 (`@IsUUID('7')`, `new ParseUUIDPipe({ version: '7' })`).
- Frontend: Vue `<script setup>`, **TanStack Query Vue** para estado de servidor en `frontend/src/queries/`, Pinia solo para estado de cliente (`stores/auth.ts` refleja la sesión y `stores/cart.ts`), clientes API en `frontend/src/api` (axios baseURL `/api` con cookie de sesión y header CSRF automático; `payments.ts` usa el mismo cliente), tipos en `src/types`, schemas zod/vee-validate en `src/validations/schemas.ts` y alias `@/` → `frontend/src`.

---

<h1 id="referencias" title="Referencias rápidas: archivos, diagramas, comandos y documentación del repositorio">10. Referencias rápidas</h1>

- `Makefile` — orquestador único de comandos (`make help`).
- `README.md` — configuración, desarrollo local, builds y lineamientos de producción.
- `docker-compose.dev.yaml` — infraestructura local (solo NATS y PostgreSQL con 3 bases).
- `docker/postgres/init/01-databases.sql` — crea `orders_db`, `products_db`, `auth_db` y sus usuarios al inicializar el volumen local.
- `.env.example` y `frontend/.env.example` — plantillas de variables para desarrollo local (credenciales manuales vacías).
- `scripts/dev.mjs` — lanzador en paralelo de servicios de desarrollo (`pnpm dev`).
- `docs/diagrams/development-environment.html` — fuente autocontenida del diagrama del entorno de desarrollo y AWS dev de imágenes;
  `development-environment.png` y `development-environment-dark.png` — variantes claro/oscuro.
- `docs/adr/0013-avatares-s3-lambda-webp.md` — decisión del flujo de avatares (S3, Lambda, reconciliación).
- `infra/terraform/README.md` y `infra/terraform/modules/image-processing/README.md` — infraestructura AWS dev y módulo de imágenes; `make tunnel` para el callback local.
- `docs/diagrams/database-mer.html` y `database-mer.png` — diagrama entidad-relación de las tres bases.
- `docs/databases/README.md` y `docs/databases/*.md` — documentación de `auth_db`, `products_db` y `orders_db`.
- `docs/DATABASE_MER.md` — resumen del modelo entidad-relación y relaciones entre bases.
- `apps/<app>/Dockerfile.prod`, `frontend/Dockerfile.prod` — artefactos de imagen para el futuro despliegue en ECS/ECR.
- `AGENTS.md` — resumen operativo para agentes/desarrolladores del monorepo.
