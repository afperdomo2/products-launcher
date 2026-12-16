# Runbook operativo

Qué hacer cuando algo falla en **products-launcher**. Cubre el entorno local (apps nativas + infra
Docker) y sirve de base para producción. **Estado actual:** no hay despliegue AWS implementado, ni
endpoints `/health`, ni CI, ni alertas/métricas; el diagnóstico se hace con logs, el monitor de NATS,
Swagger y las herramientas de Docker/Prisma. Cuando exista infraestructura AWS, ampliar este documento.

## 1. Primeros 5 minutos

1. Identificá **qué** falla (un servicio puntual, todo el frontend, un pago que no se refleja) y anotá
   el mensaje de error y la hora.
2. Verificá que la infraestructura local esté arriba:

   ```sh
   make infra-ps
   make infra-logs SERVICE=nats-server
   ```

3. Mirá los logs del servicio afectado (terminal donde corre `make dev-<app>` o `pnpm start:dev:<app>`).
   Si usás `make dev`, cada línea tiene prefijo del servicio.
4. Comprobá conectividad básica:

   ```sh
   curl -s http://localhost:8222/varz | head                # NATS vivo
   curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/docs   # gateway
   curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3003/api/docs   # payments
   ```

   `200` en Swagger indica que el proceso HTTP responde. Un microservicio NATS (`auth-ms`,
   `products-ms`, `orders-ms`) no expone HTTP: confirmá su arranque por log (`🚀 Running on PORT`),
   la conexión a su DB (`💎 Connected to the database`) y probá un endpoint del gateway que lo use.

## 2. Fallos de arranque comunes

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| `Config validation error: "X" is required` | Falta una variable en `.env` o en el entorno | Completar `.env` (ver tabla de variables en `docs/ARCHITECTURE.md`); `make env-dev` no sobreescribe un `.env` existente. `PORT` y `NATS_SERVERS` son obligatorios en todos los servicios, incluso los que no escuchan HTTP |
| `Config validation error: ... must be a valid uri` | `BASE_URL`, `FRONTEND_*_URL` o `PAYPAL_BASE_URL` con formato inválido en `payments-ms` | Corregir la URL; `BASE_URL` debe ser pública HTTPS terminada en `/api` (en local, túnel tipo ngrok) |
| `Cannot find module '@prisma/products-client'` u `orders-client` | Clientes Prisma no generados (install limpio o cambio de schema) | `make prisma-generate` y reintentar |
| `EADDRINUSE` en `3000`, `3003` o `3010` | Otro proceso ocupa el puerto (por ejemplo, gateway y un `start:dev` con `PORT` repetido) | `ss -ltnp \| grep -E ':(3000\|3003\|3010)'` y detener el proceso; o exportar otro `PORT` (si cambiás el puerto del gateway, ajustá `VITE_API_TARGET` del frontend) |
| `ECONNREFUSED` a `localhost:5432`, `27018` o `4222` | Infra Docker caída o puerto mapeado distinto | `make infra-up`, esperar healthchecks (`make infra-ps`), revisar `docker-compose.dev.yaml` y `.env` |
| `MongoServerError`/timeout en `auth-ms` | Mongo no arrancó o `DATABASE_URL` usa credenciales/base incorrectas | Revisar `make infra-logs SERVICE=db-mongo-users`; default: `mongodb://root:123456@localhost:27018/auth_db?authSource=admin` |
| `prisma migrate deploy` falla en `orders-ms` | Postgres no listo o migraciones pendientes/rotas | `make db-orders-migrate-status`; luego `make db-orders-migrate-deploy`. Si la DB es descartable en dev: `make db-orders-migrate-dev` |
| Build falla tras tocar Prisma o dependencias | `node_modules` desactualizado | `make install` y `make prisma-generate`; si sigue, `make clean-all && make setup` |

## 3. Incidentes por servicio

### `client-gateway` (HTTP `:3000`)

- **No arranca:** faltan `PORT` o `NATS_SERVERS`. Revisar log de validación.
- **`500`/errores en endpoints de productos, órdenes o auth:** el microservicio destino no está
  corriendo o el patrón NATS no coincide. Verificar logs del servicio destino y que NATS esté arriba.
- **`401 Unauthorized` en todas las requests protegidas:** token expirado (dura 2 h), `JWT_SECRET`
  distinto entre `auth-ms` y el entorno, o `auth-ms` caído. Probar login de nuevo; si persiste en
  dev, verificar `JWT_SECRET` en `.env` y reiniciar `auth-ms` y gateway.
- **Swagger no responde:** proceso caído o puerto ocupado; revisar `PORT` y logs.

### `auth-ms` (NATS + MongoDB)

- **Login devuelve `Invalid credentials`:** usuario inexistente o contraseña incorrecta. Verificar en
  Mongo (dev):

  ```sh
  docker compose -f docker-compose.dev.yaml exec db-mongo-users \
    mongosh -u root -p 123456 --authenticationDatabase admin auth_db \
    --eval 'db.users.find({}, { email: 1, isSystemUser: 1 }).pretty()'
  ```

- **El frontend siempre redirige a `/setup`:** no hay usuario con `isSystemUser: true`, o el gateway
  no puede consultar `has-system-user` (auth caído, por eso el router asume `false`). Si la DB está
  vacía, crearlo desde `/setup` o `POST /api/auth/setup`; si ya existe, revisar logs de `auth-ms` y NATS.
- **Tokens recién emitidos inválidos:** `JWT_SECRET` cambió o está vacío en `auth-ms`; reiniciar los
  servicios afectados con el mismo secreto.

### `products-ms` (NATS + SQLite)

- **Catálogo vacío:** el auto-seed solo corre al arrancar con la DB vacía; si la DB no está accesible
  o tiene datos, no siembra. Revisar log `Seeding initial products...` / `skipping seed` y que
  `DATABASE_URL` apunte a `apps/products-ms/data/dev.db`.
- **Error de SQLite (`unable to open database file`):** falta el directorio `apps/products-ms/data/`
  o permisos. En dev se puede reinicializar la base (**borra los datos locales**):
  `rm apps/products-ms/data/dev.db && make db-products-push` y reiniciar el servicio.
- **No descuenta stock o `validateProducts` falla:** el producto no existe, está `available: false`
  o sin stock; revisar con `make db-products-studio` o `GET /api/products`.

### `orders-ms` (NATS + PostgreSQL)

- **Error al crear orden:** `products-ms` rechazó stock/productos o `payments-ms` no respondió
  (`create.order`). Correlacionar logs de los tres servicios.
- **La orden queda `PENDING` aunque el usuario pagó:** ver sección 5 (incidente de pago).
- **Errores de tabla/columna inexistente:** migraciones sin aplicar. `make db-orders-migrate-status`
  y `make db-orders-migrate-deploy`. En imágenes Docker, `orders-ms` ejecuta `prisma migrate deploy`
  al arrancar; no quitar ese paso sin reemplazarlo.
- **Inspección de datos en dev:**

  ```sh
  docker compose -f docker-compose.dev.yaml exec db-pg-orders \
    psql -U postgres -d orders_db \
    -c 'SELECT id, status, paid, total_amount, created_at FROM orders ORDER BY created_at DESC LIMIT 10;'
  ```

### `payments-ms` (HTTP `:3003` + NATS)

- **No arranca:** faltan `BASE_URL`, `FRONTEND_*_URL`, `PAYPAL_BASE_URL`, `PAYPAL_CLIENT_ID` o
  `PAYPAL_SECRET`. Completar `.env`.
- **Error al crear orden de PayPal:** credenciales inválidas, entorno sandbox/live mezclado
  (revisar `PAYPAL_BASE_URL`: `https://sandbox.paypal.com` en `.env.example` para pruebas y
  `https://api-m.paypal.com` en producción) o falta de red. Confirmar logs de
  `AuthService`/`PaymentsService`.
- **El webhook no llega tras pagar:** `BASE_URL` no es pública/HTTPS o no termina en `/api`; PayPal
  envía a `${BASE_URL}/payments/payment-notification`. En local, exponer el puerto `3003` con ngrok y
  actualizar `BASE_URL`; registrar/verificar el webhook con los endpoints `POST /api/payments/webhooks`
  y `GET /api/payments/webhooks` (Swagger en `:3003/api/docs`).
- **El frontend no puede llamar a pagos (CORS/red):** `VITE_PAYMENTS_URL` apunta a un host/puerto
  incorrecto o `payments-ms` está caído. En dev se lee de `frontend/.env`; en prod es **build-time**:
  corregir el build-arg y reconstruir la imagen del frontend.
- **Redirecciones post-pago incorrectas:** revisar `FRONTEND_RETURN_URL` y `FRONTEND_CANCEL_URL`.
- **Pago capturado pero la orden no pasa a `PAID`:** `orders-ms` caído al emitir `payment.created`,
  evento perdido (NATS core no persiste mensajes) o error al procesar el evento. Ver sección 5.

### `frontend` (Vite `:3010` / Nginx `:80`)

- **502 en `/api`:** `client-gateway` caído o `VITE_API_TARGET`/proxy de Nginx mal configurado.
- **Página en blanco o error de build:** correr `make frontend-build` y revisar salida de `vue-tsc`;
  en dev revisar consola de Vite.
- **Errores de conexión con pagos:** sección `payments-ms` (`VITE_PAYMENTS_URL`).
- **404 al refrescar rutas en prod:** el fallback de SPA de `frontend/nginx.conf` no debe alterarse.

## 4. Infraestructura local

| Componente | Verificar | Reiniciar | Precaución |
| --- | --- | --- | --- |
| NATS | `curl -s http://localhost:8222/varz`; `make infra-logs SERVICE=nats-server` | `make infra-up` | NATS core no persiste mensajes en vuelo: una caída puede perder eventos (`payment.created`) |
| PostgreSQL | `make infra-ps` (healthy); logs `SERVICE=db-pg-orders` | `make infra-up` | `make infra-down-v` borra los datos |
| MongoDB | `make infra-ps` (healthy); logs `SERVICE=db-mongo-users` | `make infra-up` | `make infra-down-v` borra los datos |
| SQLite (`products-ms`) | Archivo `apps/products-ms/data/dev.db` | Reiniciar `products-ms` | Borrar el archivo pierde productos locales (el seed se regenera) |

`make infra-down` conserva volúmenes; `make infra-down-v` los elimina.

## 5. Incidente de pago (flujo crítico)

Flujo: `POST /api/orders` → `orders-ms` valida stock en `products-ms` → `payments-ms` crea orden
PayPal → usuario paga → PayPal llama al webhook → `payments-ms` emite `payment.created` → `orders-ms`
marca la orden `PAID`/`paid` y crea `PaidOrder`.

1. Confirmar en los logs de `orders-ms` que la orden se creó y qué estado tiene (`PENDING`).
2. Confirmar en los logs de `payments-ms` si llegó `POST /api/payments/payment-notification` y si se
   emitió `payment.created`.
3. Si no llegó el webhook: revisar en el dashboard de PayPal el evento `PAYMENT.CAPTURE.COMPLETED`,
   la URL registrada y que `BASE_URL` sea accesible desde internet. PayPal permite reenviar el evento
   desde su dashboard; reenviarlo con `orders-ms` y `payments-ms` arriba.
4. Si llegó y se emitió pero la orden sigue `PENDING`: revisar logs de `orders-ms` y que estuviera
   suscripto a NATS en el momento del evento. Hoy **no hay endpoint de reintento/reprocesamiento** ni
   outbox; no editar la base a mano en un entorno compartido sin respaldo y aprobación.
5. Documentar el incidente (hora, orden, paymentId, logs sin secretos) y abrir un issue si falta una
   herramienta de reprocesamiento.

## 6. Recuperación y rollback

- **Reinicio simple (dev):** detener el proceso (`Ctrl+C` / `make dev`) y levantarlo de nuevo con
  `make dev-<app>` o `make dev`. Los microservicios no guardan estado en memoria.
- **Reconstrucción limpia (dev):** `make clean && make setup && make build`.
- **Reset total de infra local (destructivo):** `make infra-down-v && make infra-up` y volver a correr
  migraciones/sync (`make db-orders-migrate-deploy`, `make db-products-push`).
- **Producción/AWS:** todavía no hay pipeline ni despliegue; el rollback se define cuando se implemente
  Terraform/ECS (imágenes ECR inmutables por SHA y rollback a task definition anterior).

## 7. Límites conocidos y escalamiento

- No hay `/health` en gateway/payments, ni métricas, trazas o alertas; no hay CI. Los logs van a
  stdout/stderr.
- No hay reprocesamiento de webhooks ni reintentos/DLQ para eventos NATS.
- Si el problema excede estos pasos, juntá: servicio y hora, mensaje de error, comandos ejecutados,
  salida de logs (sin secretos) y estado de la orden/pago si aplica; abrí un issue en el repositorio
  o escalá a quien mantiene el proyecto.
