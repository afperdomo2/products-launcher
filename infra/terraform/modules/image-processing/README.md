# Módulo `image-processing`

Recursos AWS para subir y procesar imágenes de la aplicación: bucket S3 de uploads, cola SQS con
DLQ, Lambda Node.js ARM64 que convierte originales a WebP liviano, IAM acotado, logs, métricas y
alarmas.

## Qué crea

| Recurso | Detalle |
|---|---|
| **S3** | Bucket `${org_name}-${project_name}-${environment}-uploads` |
| Ownership / cifrado | `BucketOwnerEnforced`, SSE-S3 (`AES256`) |
| Block Public Access | ACLs públicas bloqueadas; bucket policy permitida (lectura pública acotada) |
| CORS | Orígenes de `allowed_origins`, métodos `GET`, `HEAD`, `PUT`, header `ETag` |
| Policy S3 | `s3:GetObject` público **solo** en `users/*` y deny de `s3:*` sin TLS |
| Notificación S3 | `ObjectCreated:*` de `users/*` con sufijos `-original.jpg`, `.jpeg`, `.png`, `.webp` hacia SQS |
| **SQS** | Cola principal (long polling 10 s, retención 1 día, `maxReceiveCount = 3`; visibility timeout configurable, 90 s en dev / 360 s en prod) + DLQ (retención 14 días) |
| **Lambda** | Node.js 22, ARM64, 1024 MB, timeout 60 s, disparada por SQS |
| Lambda env | `API_URL`, `API_KEY`, `S3_BUCKET`, `NODE_ENV`, `WEBP_QUALITY` |
| **IAM** | Rol de ejecución con `s3:GetObject`/`s3:PutObject` solo en `users/*`, consumo de SQS y escritura de logs |
| **CloudWatch** | Log group con retención configurable y metric filters de éxito/error |
| **SNS** | Topic de alarmas solo si `alarm_emails` no está vacío |
| **Alarmas** | DLQ con mensajes, errores de Lambda, p95 de duración y backlog de la cola |

## Flujo

1. El navegador sube un original a `users/{userId}/img-{imageId}-original.{ext}` con una URL prefirmada.
2. S3 notifica el `ObjectCreated` a SQS.
3. La Lambda descarga el original, lo procesa con `sharp` (`.rotate()` + resize 256×256 `cover` +
   WebP con `webp_quality`) y lo sube a `users/{userId}/img-{imageId}-avatar.webp` con
   `Cache-Control` inmutable.
4. La Lambda llama a `PATCH {backend_api_url}/api/internal/avatars/{imageId}/processed` con
   `X-Internal-Api-Key` y `{ "avatarKey": "..." }`.
5. Si la Lambda falla, SQS reintenta hasta 3 veces y luego mueve el mensaje a la DLQ.

`backend_api_url` **no** incluye `/api` (la Lambda lo añade) y `internal_api_key` debe coincidir
con `INTERNAL_API_KEY` del backend. En `dev` es la URL del túnel local.

## Prefijos

- `users/*`: avatares de usuarios. Lectura pública por URL, escritura solo con URL prefirmada o
  desde la Lambda. La notificación y los permisos de la Lambda están acotados a este prefijo.
- `products/*`: reservado para fotos de productos en una fase posterior. La policy pública, la
  notificación y los permisos se ampliarán cuando exista ese flujo; no se recrea el bucket.

## Variables

| Variable | Tipo | Obligatoria | Descripción |
|---|---|---|---|
| `org_name` | string | Sí | Prefijo de organización del bucket |
| `project_name` | string | Sí | Prefijo de proyecto de recursos |
| `environment` | string | Sí | `dev` o `prod` |
| `allowed_origins` | list(string) | Sí | Orígenes CORS del navegador (no vacío) |
| `backend_api_url` | string | Sí | URL base pública del backend/gateway sin `/api` |
| `internal_api_key` | string (sensible) | Sí | Secreto compartido con el backend para `X-Internal-Api-Key` |
| `webp_quality` | number | No (`80`) | Calidad WebP 1-100 |
| `sqs_visibility_timeout_seconds` | number | No (`360`) | Timeout de visibilidad de la cola SQS; mayor al timeout de la Lambda (60 s). En dev se usa `90` |
| `force_destroy` | bool | No (`false`) | Permite destruir el bucket con objetos; solo dev |
| `alarm_emails` | list(string) | No (`[]`) | Emails suscriptos al topic SNS de alarmas |
| `log_retention_days` | number | No (`14`) | Retención de logs de CloudWatch |
| `alarm_dlq_threshold` | number | No (`1`) | Mensajes en DLQ que disparan la alarma (>=) |
| `alarm_errors_threshold` | number | No (`1`) | Errores de Lambda en 5 min que disparan la alarma (>=) |
| `alarm_duration_threshold_ms` | number | No (`45000`) | p95 de duración que dispara la alarma de timeout |
| `alarm_backlog_threshold` | number | No (`1`) | Mensajes en cola principal que disparan la alarma de backlog (>=) |

## Outputs

| Output | Descripción |
|---|---|
| `bucket_name` / `bucket_arn` / `bucket_url` | Datos del bucket S3 |
| `lambda_function_name` / `lambda_function_arn` | Datos de la Lambda |
| `sqs_queue_url` / `sqs_dlq_url` | URLs de la cola principal y la DLQ |
| `cloudwatch_log_group` | Log group de la Lambda |
| `alarm_topic_arn` | ARN del topic SNS (vacío si no hay `alarm_emails`) |

## Empaquetado de la Lambda

Terraform ejecuta `npm install --os=linux --cpu=arm64 --libc=glibc --omit=dev` dentro de `lambda/`
cuando cambian `package.json` o `package-lock.json`, y empaqueta código + `node_modules` con
`archive_file`. `lambda/node_modules/` y `lambda_function_payload.zip` están ignorados por Git y
requieren `npm` + red en el primer `apply`.

## Referencias

- [`../../README.md`](../../README.md) — Terraform del proyecto.
- [`../../environments/dev/README.md`](../../environments/dev/README.md) — uso en dev.
