# AGENTS.md — products-launcher

Monorepo **pnpm** con 5 apps NestJS (`apps/`) y una SPA Vue 3 (`frontend/`). Los servicios se comunican por **NATS**; solo `client-gateway` expone HTTP. Las dependencias están en el `package.json` raíz (los `apps/*/package.json` y `libs/*/package.json` no declaran dependencias): corré siempre `pnpm` desde la raíz. Node/pnpm fijados en Dockerfiles: Node `20.14.0`, pnpm `10.30.3`. El lockfile real es `pnpm-lock.yaml` (ignorá `frontend/package-lock.json`). Orquestador de comandos: `Makefile` (`make help`); arquitectura y destino AWS (ECS/ECR/Terraform) en `docs/ARCHITECTURE.md`.

## Apps y responsabilidades

| Ruta | Rol | Persistencia | HTTP |
| --- | --- | --- | --- |
| `apps/client-gateway` | API REST `/api`, Swagger en `/api/docs`, valida JWT delegando en `auth-ms` | — | `:3000` |
| `apps/auth-ms` | Microservicio NATS; usuarios y JWT (`JWT_SECRET`, expiración 2h) | PostgreSQL + Prisma (`@prisma/auth-client`, tabla `users`, `email` único) | — |
| `apps/products-ms` | Microservicio NATS; CRUD de productos (sin auto-seed) | PostgreSQL + Prisma (`@prisma/products-client`, tabla `Product`) | — |
| `apps/orders-ms` | Microservicio NATS; órdenes, ítems y `PaidOrder` | PostgreSQL + Prisma (`@prisma/orders-client`) | — |
| `apps/payments-ms` | Microservicio NATS; crea/captura órdenes PayPal y administra webhooks (el gateway expone `/api/payments` y el webhook de PayPal) | — | — |
| `libs/common`, `libs/config`, `libs/nats` | Código compartido (`@app/common`, `@app/config`, `@app/nats`) | — | — |
| `frontend` | Vue 3 + Vite + Pinia + Vue Router | — | `:3010` dev / `:80` Nginx prod |

## Comandos (siempre desde la raíz)

```sh
pnpm install
pnpm build:<app>          # client-gateway | auth-ms | products-ms | orders-ms | payments-ms
pnpm start:dev:<app>      # nest start <app> --watch
pnpm frontend:dev         # Vite en :3010
pnpm frontend:build       # vue-tsc && vite build
pnpm lint                 # ESLint --fix sobre {apps,libs}/**/*.ts
pnpm format               # Prettier sobre {apps,libs}/**/*.ts
pnpm test                 # Jest; también test:watch / test:cov
```

- `pnpm build` sin sufijo **solo compila `client-gateway`** (root de `nest-cli.json`); usá `pnpm build:<app>`. Salida: `dist/apps/<app>/src/main.js`.
- No hay scripts de test/build/lint por app. Jest está configurado en el `package.json` raíz (`*.spec.ts` bajo `apps/` y `libs/`, `moduleNameMapper` para `@app/*`), pero **hoy no existe ningún spec**: `pnpm test` falla con "No tests found" y no hay `test:e2e`. Un test individual: `pnpm test -- <ruta-al-archivo.spec.ts>`.
- Prisma de `products-ms`, `orders-ms` y `auth-ms` genera clients en rutas no estándar (`node_modules/@prisma/products-client`, `node_modules/@prisma/orders-client`, `node_modules/@prisma/auth-client`, gitignore). Tras un install limpio o cambio de schema corré `pnpm prisma:generate` (o `make prisma-generate`), que genera los tres.
- Migraciones: los tres servicios tienen una baseline PostgreSQL en `prisma/migrations` (Prisma no tiene `migrate down`: rollback = forward-fix o `migrate reset` en dev, destructivo). En imágenes `Dockerfile.prod`, los tres ejecutan `prisma migrate deploy` al arrancar y respaldan/restauran el CLI de Prisma alrededor de `pnpm prune --prod`: no elimines ese hack. En desarrollo local usá `make db-migrate-deploy` (o `make db-<servicio>-migrate-reset` en dev).
- Datos: no hay seeds automáticos; las bases arrancan vacías. `products-ms` ya no hace auto-seed; `auth-ms` crea el primer admin con `POST /api/auth/setup`; los datos fake se cargan manualmente por SQL/scripts. Todos los IDs son UUID v7 (`@default(uuid(7)) @db.Uuid`).

### Desarrollo local e infraestructura Docker

```sh
make setup            # .env + frontend/.env + pnpm install + prisma generate
make infra-up         # docker-compose.dev.yaml: solo NATS y PostgreSQL (3 bases)
make dev              # todos los servicios + frontend en paralelo
make dev-<app>        # un servicio en watch (auth-ms | client-gateway | orders-ms | payments-ms | products-ms)
make frontend-dev     # Vite en :3010
```

- `docker-compose.dev.yaml` contiene **solo infraestructura** (NATS `:4222`/`:8222` y un PostgreSQL `:5432` con 3 bases lógicas `orders_db`, `products_db`, `auth_db` y un usuario por base, creadas por `docker/postgres/init/01-databases.sql`); las apps corren nativas en el host. No hay `Dockerfile.dev` ni compose de producción; `apps/<app>/Dockerfile.prod` y `frontend/Dockerfile.prod` son los artefactos para el futuro deploy ECS/ECR (contexto de build = raíz del repo).
- Los scripts `pnpm start:dev:*` y los targets `make dev*`/`db-*` fijan por defecto `PORT` y `DATABASE_URL` locales: gateway `3000`, payments `3003` (solo validación de config; no escucha HTTP), `orders_app`/`orders_db`, `products_app`/`products_db` y `auth_app`/`auth_db` en `localhost:5432` (usuarios `*_app` con password `123456`). Se pueden sobreescribir exportando la variable en la shell (o `ORDERS_DATABASE_URL`/`PRODUCTS_DATABASE_URL`/`AUTH_DATABASE_URL` en make).
- `pnpm dev` (vía `scripts/dev.mjs`) corre en paralelo los servicios indicados o todos por defecto, con prefijo por servicio y propagación de señales.
- `.dockerignore` excluye `.env*`, `node_modules`, `dist`, datos locales y `.terraform` del build context.

## Arquitectura NATS

- `libs/nats` (`NatsModule`) registra `ClientsModule` con `Services.NATS_SERVICE` y `envs.natsServers`; cada app lo re-exporta en `src/modules/transports/nats.module.ts` (`payments-ms` usa `transport/` singular). Inyectá con `@Inject(Services.NATS_SERVICE)`; `Services` sale de `@app/common`.
- Los patrones no son uniformes:
  - `products-ms`: mensajes con objeto `{ cmd: 'create' | 'findAll' | 'findOne' | 'update' | 'remove' | 'validateProducts' }`.
  - `orders-ms`: strings `'create' | 'findAll' | 'findOne' | 'changeStatus'`; evento `@EventPattern('payment.created')`.
  - `auth-ms`: `'authRegister'`, `'auth.setup'`, `'auth.hasSystemUser'`, `'auth.login.user'`, `'auth.verify.user'` (verify recibe el token como string).
  - `payments-ms`: mensajes `'create.order'` (usado por `orders-ms`), `'payments.createOrder'`, `'payments.captureOrder'`, `'payments.paymentNotification'`, `'payments.createWebhook'`, `'payments.getWebhooks'`, `'payments.deleteWebhook'`; emite `'payment.created'` hacia `orders-ms`.
- Flujo de compra: `POST /api/orders` → gateway → `orders-ms` `'create'` → valida productos (`{cmd:'validateProducts'}`) → crea orden; el frontend pide la URL de pago con `POST /api/payments/create-order` → gateway → `payments-ms` (`'payments.createOrder'`) → pago en PayPal → webhook `POST /api/payments/payment-notification` en el gateway (`@Public`) → `payments-ms` (`'payments.paymentNotification'`) emite `'payment.created'` → `orders-ms` marca `PAID`/`paid` y crea `PaidOrder`; al volver, el frontend captura con `GET /api/payments/complete-order` (`@Public`) → `'payments.captureOrder'`.
- Auth: el `JwtAuthGuard` del gateway llama `'auth.verify.user'` y adjunta `user`/`token` a la request. Si no hay system user, el router del frontend fuerza `/setup`; `POST /api/auth/setup` crea el primero.
- `payments-ms` es **solo NATS** (`createMicroservice`, sin HTTP ni CORS): el frontend llama todo por `/api` al gateway (proxy de Vite en dev; proxy de Nginx a `client-gateway:3000` en prod). `create-order` y los endpoints `webhooks` requieren JWT; `complete-order` y `payment-notification` son `@Public()`.
- Webhook de PayPal: `POST /api/payments/payment-notification` en el gateway, requiere URL pública HTTPS en `BASE_URL` (en local usar ngrok apuntando al gateway `:3000`). Redirecciones post-pago: `FRONTEND_RETURN_URL` y `FRONTEND_CANCEL_URL`.

## Config y entorno

- Cada app valida sus variables con Joi en `src/config/envs.config.ts` y lanza error al arrancar si faltan. `NATS_SERVERS` es un string separado por comas que se parte en array. `@app/config` valida `PORT` y `NATS_SERVERS` al importarse (lo usa `NatsModule`), así que cualquier servicio necesita ambos.
- El código lee `DATABASE_URL` (Postgres en auth, orders y products: una base distinta por servicio) y `BASE_URL` en payments (URL pública del gateway con `/api` para el webhook de PayPal). En desarrollo local los scripts/Makefile fijan defaults apuntando a la infra Docker; en AWS ECS las inyectará la task definition/Terraform (env + secrets). `payments-ms` requiere además `PAYPAL_BASE_URL`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `FRONTEND_RETURN_URL` y `FRONTEND_CANCEL_URL`.
- Las variables `VITE_*` son **build-time** (Vite las embebe en el bundle); hoy solo `VITE_API_TARGET` (proxy de dev) y ya no hay URL de pagos build-time. En dev, `frontend/vite.config.ts` proxea `/api` a `VITE_API_TARGET` (default `http://localhost:3000`); en prod, `frontend/nginx.conf` proxea `/api/` a `client-gateway:3000` y hace fallback de SPA.
- `.env` y `frontend/.env` están gitignoreados; plantillas: `.env.example` y `frontend/.env.example` (`make env-dev` las crea). `.dockerignore` bloquea `.env*` en builds. No commitear secretos.

## Convenciones del código

- Aliases TS: `@app/common`, `@app/config`, `@app/nats` → `libs/*/src` (también mapeados en Jest). Dentro de cada app se usa `src/...` (baseUrl del `tsconfig.app.json`); entre archivos del mismo módulo, relativo `./...`.
- Prettier: comillas simples, trailing commas `all`, LF. ESLint raíz con `@typescript-eslint/recommended` + prettier. `any` está permitido y los chequeos estrictos desactivados (`strictNullChecks`, `noImplicitAny`, `strictBindCallApply` en `false`; decoradores activos; `ES2021`/CommonJS). No agregues flags estrictos.
- Imports agrupados con línea en blanco: Nest/externos, internos (`src/...` o `@app/...`), relativos. No hay plugin de orden de imports.
- Los servicios Prisma extienden `PrismaClient` e implementan `onModuleInit` con `$connect()`; importá `PrismaClient` desde `@prisma/products-client` / `@prisma/orders-client` / `@prisma/auth-client` (no `@prisma/client`). IDs de entidades y DTOs/params usan UUID v7 (`@IsUUID('7')`, `new ParseUUIDPipe({ version: '7' })`).
- Logging con `new Logger('<Clase>')`. En microservicios lanzá `new RpcException({ statusCode: HttpStatus.X, message })`; en el gateway reenviá con `RpcException` y dejá que `RpcCustomExceptionFilter` (exportado desde `@app/common`) mapee a HTTP.
- DTOs con `class-validator` y `class-transformer` (`@Type(() => Number)` para números que llegan como string). Todos los `main.ts` usan `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`.
- Frontend: Vue con `<script setup>`, **TanStack Query Vue** para estado de servidor en `frontend/src/queries/` (queries, mutations, caché e invalidación; `QueryClient` en `src/queryClient.ts`), Pinia solo para estado de cliente (`stores/auth.ts` con token de sesión y `stores/cart.ts`), clientes API en `frontend/src/api` (axios con baseURL `/api` y token en `localStorage`; `payments.ts` usa el mismo cliente), tipos en `src/types`, schemas zod/vee-validate en `src/validations/schemas.ts`, alias `@/` → `frontend/src`.
- UI/UX y responsive del frontend están normados en `docs/frontend/` (**leer antes de crear o modificar vistas/componentes**): `docs/frontend/README.md` (índice), `ui-ux.md`, `responsive.md` y `new-view-checklist.md`. Reglas mínimas: CSS scoped + media queries (sin Tailwind), toda fila de tabla con `data-label` en cada `<td>`, `BaseTable` en móvil usa `:deep(tr)`/`:deep(td[data-label])`, inputs `16px` en ≤768px, paginación siempre con `BasePagination`, IDs UUID mostrados con prefijo de 8 caracteres y `:title` (sin saltos de línea), y verificar a 390px y en escritorio antes de cerrar.

## Planes y resúmenes de cambios

### Cuánto detalle

- **Cambio pequeño** (1-2 archivos, sin UI, datos ni flujo nuevo): resumen de 3 líneas, sin diagramas.
- **Cambio mediano o grande** (UI nueva, flujo nuevo, cambios en datos o API, 3+ archivos): presenta un plan antes de escribir código y espera mi aprobación.

### Formato del plan

Incluye solo las secciones que apliquen al cambio:

1. **Objetivo**: qué se logra, en 2 líneas.
2. **Interfaz** (si hay UI web, móvil o de escritorio): wireframe ASCII del antes y del después, y los estados relevantes (cargando, vacío, error).
3. **Flujo**: diagrama ASCII del recorrido de punta a punta, según la arquitectura del proyecto (por ejemplo: pantalla → estado → servicio → API → lógica → base de datos; o evento → proceso → resultado).
4. **Datos y contratos**: esquema de datos antes/después; endpoints o interfaces nuevas con entrada y salida.
5. **Archivos**: tabla `archivo | qué cambia | por qué`. Explica el efecto del cambio, no solo el nombre del archivo.
6. **Decisiones y riesgos**: si hay dos o más formas razonables, preséntalas con pros y contras y espera mi decisión. Señala qué podría romperse.
7. **Verificación**: cómo comprobar que funciona (pruebas, pasos manuales).

### Reglas para los diagramas

- Usa ASCII (máximo 80 columnas). No uses Mermaid en la terminal.
- Marca `[NUEVO]` lo que se agrega y `[CAMBIA]` lo que se modifica; lo demás es existente.
- Un diagrama por idea; no dibujes lo que no cambia ni lo que es obvio.
- Si el plan es grande, guárdalo también en `docs/plans/<nombre>.md` con diagramas Mermaid y dime la ruta.

### Al terminar

Resume lo hecho con un diagrama del flujo resultante, qué cambió en la UI o en los datos, las diferencias respecto al plan y lo que falta por verificar.
