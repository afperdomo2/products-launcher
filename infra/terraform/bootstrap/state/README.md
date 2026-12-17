# Terraform — bootstrap del state

Root module que se ejecuta **una sola vez** para crear el bucket S3 que guarda el state remoto de
los entornos de Terraform. No es un entorno de aplicación.

Usa **state local** (`terraform.tfstate`, ignorado por git) porque el bucket que crea todavía no
existe.

## Qué crea

| Recurso | Configuración |
|---|---|
| `aws_s3_bucket` | `afperdomocorp-products-launcher-tfstate` |
| Versioning | Habilitado |
| Cifrado | SSE-S3 (`AES256`) |
| Block Public Access | ACLs, políticas y buckets públicos bloqueados |
| Ownership | `BucketOwnerEnforced` |
| Lifecycle | Aborta multipart incompletos a 7 días; expira versiones no actuales a 90 días |
| Policy | Deniega `s3:*` sin TLS (`aws:SecureTransport = false`) |
| Protección | `prevent_destroy = true` |

## Variables

| Variable | Tipo | Default | Descripción |
|---|---|---|---|
| `aws_region` | string | `us-east-2` | Región del bucket; debe ser `us-east-2` |
| `aws_account_id` | string | — (obligatorio) | Cuenta AWS usada por `allowed_account_ids` |
| `state_bucket_name` | string | — (obligatorio) | Nombre global del bucket de state |
| `project_name` | string | `products-launcher` | Proyecto para tags |
| `owner` | string | `afperdomo2` | Owner para tags |
| `repository` | string | `afperdomo2/products-launcher` | Repositorio para tags |

`terraform.tfvars` está **ignorado por git**. Se versiona solo `terraform.tfvars.example`:

```bash
cp terraform.tfvars.example terraform.tfvars
```

## Uso

```bash
cd infra/terraform/bootstrap/state
cp terraform.tfvars.example terraform.tfvars
eval "$(aws configure export-credentials --format env)"

terraform init
terraform fmt -recursive
terraform validate
terraform plan -out=bootstrap.tfplan
terraform show bootstrap.tfplan
terraform apply bootstrap.tfplan
```

Desde la raíz del repo:

```bash
make tf-bootstrap-plan
make tf-bootstrap-apply
```

Outputs:

```bash
terraform output state_bucket_name
terraform output state_bucket_arn
```

## Después del bootstrap

Los entornos ya pueden inicializar su backend remoto. Cada uno usa el mismo bucket con una key
propia:

| Entorno | Bucket | Key |
|---|---|---|
| dev | `afperdomocorp-products-launcher-tfstate` | `dev/terraform.tfstate` |
| prod (a futuro) | `afperdomocorp-products-launcher-tfstate` | `prod/terraform.tfstate` |

Luego, en el entorno correspondiente:

```bash
make tf-init-dev
# o, si cambió backend.tf:
make tf-init-reconfigure-dev
```

El `prevent_destroy` evita borrar el bucket por accidente. Si alguna vez hay que destruirlo, se
requiere una decisión explícita y quitar esa protección.

## Referencias

- [`../../README.md`](../../README.md) — Terraform del proyecto.
- [`../../.gitignore`](../../.gitignore) — artefactos y variables locales ignorados.
