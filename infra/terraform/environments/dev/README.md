# Terraform — entorno `dev`

Entorno de desarrollo de Products Launcher. Es el único entorno que se usa por ahora; la
aplicación (NestJS, Vue, PostgreSQL y NATS) corre local y AWS solo aporta los recursos de
infraestructura del proyecto.

## State remoto

| Dato | Valor |
|---|---|
| Bucket | `afperdomocorp-products-launcher-tfstate` |
| Key | `dev/terraform.tfstate` |
| Región | `us-east-2` |
| Cifrado | SSE-S3 (`AES256`) |
| Lock | `use_lockfile = true` |

El bucket se crea una sola vez con [`bootstrap/state`](../../bootstrap/state/README.md). El state
de este entorno **no** se comparte con prod: cada root module usa su propia key.

## Alcance actual

**Fase 1:** provider AWS con `allowed_account_ids`, `default_tags`, variables por entorno y backend
remoto.

**Fase 2:** módulo [`image-processing`](../../modules/image-processing/README.md) con el bucket S3
de uploads (`afperdomocorp-products-launcher-dev-uploads`), CORS para `http://localhost:3010`,
lectura pública acotada a `users/*` y deny TLS. `products/*` queda reservado para las fotos de
productos; la policy se ampliará cuando exista ese flujo.

**Fase 3 (actual):** procesamiento de avatares:

- SQS principal + DLQ, notificación S3 de originales en `users/*` (`-original.jpg`, `.jpeg`,
  `.png`, `.webp`);
- Lambda `products-launcher-dev-image-processor` (Node.js 22, ARM64, 1024 MB, timeout 60 s) con
  `sharp` que genera `users/{userId}/img-{imageId}-avatar.webp` (256×256, calidad `webp_quality`)
  y llama al callback del backend;
- rol IAM acotado a `users/*`, cola y logs; log group, metric filters y 4 alarmas (DLQ, errores,
  duración p95 y backlog); topic SNS solo si `alarm_emails` no está vacío;
- `backend_api_url` apunta al túnel local (sin `/api`) y `internal_api_key` debe coincidir con
  `INTERNAL_API_KEY` del gateway. En dev el callback completo se prueba cuando el backend expone
  `PATCH /api/internal/avatars/{avatarId}/processed` (Fase 4).

**Fases siguientes:**

- Backend (auth-ms/gateway, presigned + callback) y frontend con TanStack Query.

## Túnel para el callback de la Lambda

En dev la Lambda corre en AWS y necesita llamar al backend local mediante una URL pública HTTPS.
La URL del túnel se configura en `backend_api_url` de `terraform.tfvars` (sin `/api`) y se aplica a la
Lambda con Terraform:

```bash
# En una terminal: app local arriba (make dev) y luego el túnel
make tunnel
# cloudflared imprime https://<algo>.trycloudflare.com

# Pegar esa URL en infra/terraform/environments/dev/terraform.tfvars:
# backend_api_url = "https://<algo>.trycloudflare.com"

make tf-plan-dev
make tf-apply-dev
```

- Si la URL del túnel cambia, hay que actualizarla y volver a aplicar.
- Si el callback falla (túnel caído o URL vieja), la Lambda igual genera el WebP en S3, pero el
  avatar queda en `PROCESSING`; en dev la cola reintenta cada **90 s** (visibility timeout) y el
  frontend muestra un aviso a los 30 s con botón **Actualizar estado**.
- Si la Lambda ya había procesado el WebP antes de que el frontend confirmara la subida, el
  `confirm` lo detecta en S3 y marca el avatar como `READY` sin depender del callback.

## Variables

| Variable | Obligatoria | Default | Descripción |
|---|---|---|---|
| `aws_region` | No | `us-east-2` | Región AWS; solo se admite `us-east-2` |
| `aws_account_id` | Sí | — | Cuenta AWS usada por `allowed_account_ids` |
| `org_name` | No | `afperdomocorp` | Prefijo de organización para nombres de recursos |
| `project_name` | No | `products-launcher` | Prefijo de recursos y tags |
| `environment` | No | `dev` | Entorno; `dev` o `prod` |
| `owner` | No | `afperdomo2` | Owner para tags |
| `repository` | No | `afperdomo2/products-launcher` | Repositorio para tags |
| `allowed_origins` | No | `["http://localhost:3010"]` | Orígenes CORS del navegador para subir a S3 |
| `backend_api_url` | Sí | — | URL pública del gateway local (túnel), sin `/api` |
| `internal_api_key` | Sí (sensible) | — | Secreto compartido con el backend para `X-Internal-Api-Key` |
| `webp_quality` | No | `80` | Calidad WebP 1-100 |
| `alarm_emails` | No | `[]` | Emails del topic SNS de alarmas (vacío = sin topic) |
| `log_retention_days` | No | `14` | Retención de logs CloudWatch de la Lambda |

`terraform.tfvars` está ignorado por git. Partir del ejemplo:

```bash
cp terraform.tfvars.example terraform.tfvars
# reemplazar aws_account_id por el account ID real
```

## Uso

```bash
eval "$(aws configure export-credentials --format env)"
make tf-init-dev
make tf-plan-dev
terraform -chdir=infra/terraform/environments/dev show dev.tfplan
make tf-apply-dev
make tf-output-dev
```

El `apply` aplica exactamente el plan guardado por `tf-plan-dev`; si no existe `dev.tfplan`, falla.
`tf-destroy-dev` exige `CONFIRM=dev`. El primer `apply` de la Fase 3 ejecuta `npm install` dentro
de `modules/image-processing/lambda/` para empaquetar `sharp` para Linux ARM64 (requiere `npm` y
red). El callback completo de la Lambda necesita el túnel activo apuntando al gateway local y que
`backend_api_url` en `terraform.tfvars` tenga esa URL (ver sección anterior).

## Relacionado

- [`../../README.md`](../../README.md) — Terraform del proyecto.
- [`../../bootstrap/state/README.md`](../../bootstrap/state/README.md) — creación del bucket de state.
