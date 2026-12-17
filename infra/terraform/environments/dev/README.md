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

**Fases siguientes:**

- SQS + DLQ + Lambda de procesamiento WebP y alarmas.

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
`tf-destroy-dev` exige `CONFIRM=dev`.

## Relacionado

- [`../../README.md`](../../README.md) — Terraform del proyecto.
- [`../../bootstrap/state/README.md`](../../bootstrap/state/README.md) — creación del bucket de state.
