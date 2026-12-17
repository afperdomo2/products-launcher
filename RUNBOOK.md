# Runbook operativo

Qué hacer cuando algo falla en **products-launcher**. Cubre el entorno local (apps nativas + infra
Docker) y la infraestructura **AWS dev** de avatares (Terraform: S3, SQS, Lambda, CloudWatch). **Estado
actual:** no hay despliegue de las apps en AWS (ECS/ECR pendiente), ni endpoints `/health`, ni CI;
el diagnóstico local se hace con logs, el monitor de NATS, Swagger y las herramientas de Docker/Prisma.
Cuando exista infraestructura ECS/ALB/RDS, ampliar este documento.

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
   curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/docs   # gateway (único HTTP)
   ```

   `200` en Swagger indica que el proceso HTTP responde. Los microservicios NATS (`auth-ms`,
   `products-ms`, `orders-ms`, `payments-ms`) no exponen HTTP: confirmá su arranque por log
   (`🚀 Payments microservice running` en payments), la conexión a su DB (`💎 Connected to the
   database` en auth/products/orders) y probá un endpoint del gateway que lo use.

## 2. Fallos de arranque comunes

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| `Config validation error: "X" is required` | Falta una variable en `.env` o en el entorno | Completar `.env` (ver tabla de variables en `docs/ARCHITECTURE.md`); `make env-dev` no sobreescribe un `.env` existente. `PORT` y `NATS_SERVERS` son obligatorios en todos los servicios, incluso los que no escuchan HTTP |
| `Config validation error: ... must be a valid uri` | `BASE_URL`, `FRONTEND_*_URL` o `PAYPAL_BASE_URL` con formato inválido en `payments-ms` | Corregir la URL; `BASE_URL` debe ser pública HTTPS terminada en `/api` (en local, túnel tipo ngrok) |
| `Cannot find module '@prisma/products-client'`, `orders-client` o `auth-client` | Clientes Prisma no generados (install limpio o cambio de schema) | `make prisma-generate` y reintentar |
| `EADDRINUSE` en `3000` o `3010` | Otro proceso ocupa el puerto (por ejemplo, gateway y un `start:dev` con `PORT` repetido) | `ss -ltnp \| grep -E ':(3000\|3010)'` y detener el proceso; o exportar otro `PORT` (si cambiás el puerto del gateway, ajustá `VITE_API_TARGET` del frontend) |
| `ECONNREFUSED` a `localhost:5432` o `4222` | Infra Docker caída o puerto mapeado distinto | `make infra-up`, esperar healthchecks (`make infra-ps`), revisar `docker-compose.dev.yaml` y `.env` |
| `Can't reach database server` / `P1001` en auth, products u orders | PostgreSQL no arrancó, el volumen no se inicializó o `DATABASE_URL` usa credenciales/base incorrectas | Revisar `make infra-logs SERVICE=db-pg`; los defaults son `*_app:123456@localhost:5432/{orders_db,products_db,auth_db}`. Si el volumen es viejo y no tiene las 3 bases: `make infra-down-v && make infra-up && make db-migrate-deploy` |
| `prisma migrate deploy` falla | Postgres no listo o migraciones pendientes/rotas | `make db-<servicio>-migrate-status`; luego `make db-migrate-deploy`. Si la DB es descartable en dev: `make db-<servicio>-migrate-reset` (destructivo) |
| Build falla tras tocar Prisma o dependencias | `node_modules` desactualizado | `make install` y `make prisma-generate`; si sigue, `make clean-all && make setup` |

## 3. Incidentes por servicio

### `client-gateway` (HTTP `:3000`)

- **No arranca:** faltan `PORT` o `NATS_SERVERS`. Revisar log de validación.
- **`500`/errores en endpoints de productos, órdenes, pagos o auth:** el microservicio destino no está
  corriendo o el patrón NATS no coincide. Verificar logs del servicio destino y que NATS esté arriba.
- **`502`/`500` en `POST /api/payments/create-order` o `GET /api/payments/complete-order`:** revisar
  logs de `payments-ms` y la respuesta de PayPal; el gateway solo reenvía por NATS.
- **`401 Unauthorized` en todas las requests protegidas:** cookie de sesión ausente/vencida/revocada
  o `auth-ms` caído. Revisar la cookie `session` en el navegador y la tabla `sessions`; si `auth-ms` o
  NATS están caídos el gateway responde `503`. Probar login de nuevo.
- **`403 Invalid CSRF token` en mutaciones:** falta la cookie `csrf_token` o el header `X-CSRF-Token`;
  volver a iniciar sesión (las setea el login) y verificar que axios no esté bloqueando cookies.
- **Swagger no responde:** proceso caído o puerto ocupado; revisar `PORT` y logs.

### `auth-ms` (NATS + PostgreSQL)

- **Login devuelve `Invalid credentials`:** usuario inexistente o contraseña incorrecta. Verificar en
  Postgres (dev):

  ```sh
  docker compose -f docker-compose.dev.yaml exec db-pg \
    psql -U auth_app -d auth_db \
    -c 'SELECT id, email, role FROM users;'
  ```

- **El frontend siempre redirige a `/setup`:** no hay usuario con `role = 'ADMIN'`, o el gateway
  no puede consultar `has-system-user` (auth caído, por eso el router asume `false`). Si la DB está
  vacía, crearlo desde `/setup` o `POST /api/auth/setup` (crea el primer `ADMIN`); si ya existe,
  revisar logs de `auth-ms` y NATS.
- **Error `Unique constraint failed on the fields: (email)`:** ya existe un usuario con ese email; el
  índice único lo garantiza en la base.
- **Sesión inválida apenas iniciada:** `auth-ms` no pudo crear/leer la fila en `sessions` (revisar
  migración `20261217010000_add_sessions` y conexión a `auth_db`) o `SESSION_TTL_DAYS`/`SESSION_MAX_DAYS`
  son inválidos (Joi exige enteros ≥ 1). Las sesiones sobreviven reinicios porque viven en PostgreSQL.

### `products-ms` (NATS + PostgreSQL)

- **Catálogo vacío:** no hay auto-seed; la base arranca vacía y los productos se crean por
  `POST /api/products` (o con un script/SQL manual). Verificar que
  `DATABASE_URL` apunte a `products_db`.
- **Errores de conexión/migración:** revisar `make db-products-migrate-status`; aplicar con
  `make db-migrate-deploy`. En dev se puede reinicializar la base (**borra los datos locales**):
  `make db-products-migrate-reset` y reiniciar el servicio.
- **`ParseUUIDPipe` / 400 al buscar un producto:** los IDs de producto son UUID v7 (no enteros);
  copiar el `id` completo desde `GET /api/products` o `make db-products-studio`.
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
  docker compose -f docker-compose.dev.yaml exec db-pg \
    psql -U orders_app -d orders_db \
    -c 'SELECT id, status, paid, total_amount, created_at FROM orders ORDER BY created_at DESC LIMIT 10;'
  ```

  `orders.product_id`/`user_id` son UUID; `product_id` referencia lógicamente a `products_db` y
  `user_id` a `auth_db` (sin FK entre bases). Cada base se consulta con su propio usuario/base.

### `payments-ms` (NATS + API PayPal)

- **No arranca:** faltan `BASE_URL`, `FRONTEND_*_URL`, `PAYPAL_BASE_URL`, `PAYPAL_CLIENT_ID` o
  `PAYPAL_SECRET`. Completar `.env`.
- **Error al crear orden de PayPal:** credenciales inválidas, entorno sandbox/live mezclado
  (revisar `PAYPAL_BASE_URL`: `https://sandbox.paypal.com` en `.env.example` para pruebas y
  `https://api-m.paypal.com` en producción) o falta de red. Confirmar logs de
  `AuthService`/`PaymentsService`.
- **El webhook no llega tras pagar:** `BASE_URL` no es la URL pública/HTTPS del gateway terminada en
  `/api`; PayPal envía a `${BASE_URL}/payments/payment-notification` (ruta pública del gateway). En
  local, exponer el puerto `3000` del gateway con ngrok y actualizar `BASE_URL`; registrar/verificar el
  webhook con los endpoints `POST /api/payments/webhooks` y `GET /api/payments/webhooks` (requieren sesión,
  Swagger en `:3000/api/docs`).
- **El frontend no puede llamar a pagos:** ahora entra por `POST /api/payments/create-order` y
  `GET /api/payments/complete-order` en el gateway. Revisar que `client-gateway` y `payments-ms` estén
  arriba, la cookie de sesión (para `create-order`) y los logs de ambos servicios.
- **`401` al crear orden de pago:** cookie de sesión ausente o expirada; el endpoint requiere sesión.
- **Redirecciones post-pago incorrectas:** revisar `FRONTEND_RETURN_URL` y `FRONTEND_CANCEL_URL`.
- **Pago capturado pero la orden no pasa a `PAID`:** `orders-ms` caído al emitir `payment.created`,
  evento perdido (NATS core no persiste mensajes) o error al procesar el evento. Ver sección 5.

### `frontend` (Vite `:3010` / Nginx `:80`)

- **502 en `/api`:** `client-gateway` caído o `VITE_API_TARGET`/proxy de Nginx mal configurado.
- **Página en blanco o error de build:** correr `make frontend-build` y revisar salida de `vue-tsc`;
  en dev revisar consola de Vite.
- **Errores de conexión con pagos:** sección `payments-ms` (el frontend usa `/api/payments/...` del
  gateway).
- **404 al refrescar rutas en prod:** el fallback de SPA de `frontend/nginx.conf` no debe alterarse.

### Avatares e imágenes (S3 + SQS + Lambda)

Flujo: `POST /api/users/me/avatar/presigned` (sesión + CSRF) → `PUT` directo a S3 → `POST .../confirm`
→ S3/SQS/Lambda genera `avatar.webp` 256×256 → callback `PATCH /api/internal/avatars/{avatarId}/processed`
con `X-Internal-Api-Key` → `READY`. Si el callback no llega, el frontend muestra el aviso a los 30 s y
**Actualizar estado** (`POST /api/users/me/avatar/refresh`) reconcilia contra S3.

- **El avatar queda en `PROCESSING` o “La imagen se subió, pero el procesamiento no confirmó”:**
  1. Verificá que `client-gateway`/`auth-ms` estén arriba (`make dev`) y que el túnel esté activo
     (`make tunnel`). El comando imprime dónde pegar la URL.
  2. Confirmá que `backend_api_url` en `infra/terraform/environments/dev/terraform.tfvars` tenga la URL
     actual del túnel (sin `/api`) y que la Lambda la recibió:
     ```sh
     aws lambda get-function-configuration \
       --function-name products-launcher-dev-image-processor \
       --query 'Environment.Variables.API_URL' --output text
     ```
     Si no coincide: `make tf-plan-dev && make tf-apply-dev`.
  3. Mirá los logs de la Lambda:
     ```sh
     aws logs tail /aws/lambda/products-launcher-dev-image-processor --follow
     ```
     Un `BackendNotificationError: fetch failed` indica que el callback no pudo alcanzar el túnel/backend.
  4. En la UI apretá **Actualizar estado** (reconcilia S3 → DB y marca `READY` si el WebP existe) o
     recargá `/profile`. Si la Lambda nunca generó el WebP, volvé a subir la foto.
  5. Para inspeccionar o forzar el estado del usuario en local:
     ```sh
     docker compose -f docker-compose.dev.yaml exec db-pg \
       psql -U auth_app -d auth_db \
       -c "SELECT email, avatar_status, avatar_id, avatar_key FROM users ORDER BY updated_at DESC LIMIT 5;"
     ```
- **La URL del túnel cambió:** las quick tunnels de Cloudflare son efímeras. Corré `make tunnel`,
  actualizá `backend_api_url` y aplicá `make tf-plan-dev && make tf-apply-dev`.
- **La alarma `products-launcher-dev-image-dlq-messages-high` está en `ALARM`:** hay mensajes en la
  DLQ (la Lambda falló 3 veces, por ejemplo callback caído). Revisar el mensaje con
  `aws sqs receive-message --queue-url $(terraform -chdir=infra/terraform/environments/dev output -raw sqs_dlq_url) --max-number-of-messages 1`.
  Si el avatar ya está `READY`, purgar la DLQ:
  `aws sqs purge-queue --queue-url $(terraform -chdir=infra/terraform/environments/dev output -raw sqs_dlq_url)`;
  la alarma vuelve a `OK` en la siguiente evaluación. En dev el `visibility_timeout` de la cola es 90 s
  (en prod 360 s) para que los reintentos sean más rápidos.
- **`Invalid CSRF token` / `401` al subir o actualizar:** el navegador perdió la cookie de sesión o
  `csrf_token`; iniciar sesión de nuevo. El `PUT` a S3 no lleva cookies ni CSRF (es directo con URL
  firmada), pero `presigned`, `confirm` y `refresh` sí los exigen.
- **Error de validación de archivo:** solo JPG/PNG/WEBP, `Content-Type` coherente y ≤ 5 MB. La foto de
  cámara se captura como JPEG 512×512 y sigue el mismo flujo; requiere HTTPS o `localhost` para
  `getUserMedia` (si no está disponible, se usa el selector nativo con `capture="user"`).
- **Sospecha de callback antes del confirm:** `confirm` consulta S3 y marca `READY` si el WebP ya
  existe, así que no queda trabado; si igual queda `PROCESSING`, usar **Actualizar estado**.
- **Error de credenciales AWS en `presigned`/`confirm`:** exportar credenciales temporales antes de
  levantar las apps (`eval "$(aws configure export-credentials --format env)"`). No guardar claves en
  `.env`.
- **Alarmas y métricas:** en AWS Console → CloudWatch → Alarms (prefijo `products-launcher-dev`),
  Logs Insights sobre `/aws/lambda/products-launcher-dev-image-processor` y namespace custom
  `ProductsLauncher/ImageProcessing` (`ImageProcessingSuccess`/`ImageProcessingError`). No hay
  dashboard propio de CloudWatch.

## 4. Infraestructura local

| Componente | Verificar | Reiniciar | Precaución |
| --- | --- | --- | --- |
| NATS | `curl -s http://localhost:8222/varz`; `make infra-logs SERVICE=nats-server` | `make infra-up` | NATS core no persiste mensajes en vuelo: una caída puede perder eventos (`payment.created`) |
| PostgreSQL | `make infra-ps` (healthy); logs `SERVICE=db-pg` | `make infra-up` | `make infra-down-v` borra los datos de las 3 bases (`orders_db`, `products_db`, `auth_db`) |

`make infra-down` conserva volúmenes; `make infra-down-v` los elimina.

## 5. Incidente de pago (flujo crítico)

Flujo: `POST /api/orders` → `orders-ms` valida stock en `products-ms`; el frontend crea la orden de
pago con `POST /api/payments/create-order` → gateway → `payments-ms` crea orden PayPal → usuario paga
→ PayPal llama al webhook `POST /api/payments/payment-notification` del gateway → `payments-ms` emite
`payment.created` → `orders-ms` marca la orden `PAID`/`paid` y crea `PaidOrder`.

1. Confirmar en los logs de `orders-ms` que la orden se creó y qué estado tiene (`PENDING`).
2. Confirmar en los logs del gateway y de `payments-ms` que llegó
   `POST /api/payments/payment-notification` y si se emitió `payment.created`.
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
  las migraciones (`make db-migrate-deploy`). Las bases quedan vacías (no hay seeds).
- **Rollback de esquema:** Prisma no genera migraciones `down`; crear una nueva migración que revierta
  el cambio (forward-fix) o, en local, `make db-<servicio>-migrate-reset` (borra datos y reaplica).
- **Producción/AWS:** todavía no hay pipeline ni despliegue; el rollback se define cuando se implemente
  Terraform/ECS (imágenes ECR inmutables por SHA y rollback a task definition anterior).

## 7. Límites conocidos y escalamiento

- No hay `/health` en gateway/payments ni CI; los logs de las apps van a stdout/stderr. En AWS dev de
  imágenes sí hay log group, métricas, alarmas CloudWatch y SNS opcional (sin suscriptores por defecto).
- No hay reprocesamiento de webhooks ni reintentos/DLQ para eventos NATS; para avatares, la
  reconciliación contra S3 cubre callbacks perdidos y la DLQ guarda fallos de la Lambda.
- Si el problema excede estos pasos, juntá: servicio y hora, mensaje de error, comandos ejecutados,
  salida de logs (sin secretos) y estado de la orden/pago si aplica; abrí un issue en el repositorio
  o escalá a quien mantiene el proyecto.
