# Terraform — Products Launcher

Infraestructura AWS del proyecto. Región **`us-east-2`** (la cuenta solo permite recursos en esa
región).

## Estructura

```text
infra/terraform/
├── bootstrap/state/          # Bucket S3 del state remoto (se ejecuta una vez)
├── modules/
│   └── image-processing/     # S3 uploads + SQS/DLQ + Lambda WebP + IAM + alarmas
└── environments/
    └── dev/                  # Root module independiente con su propio state
```

- Cada entorno es un **root module independiente**. No se usan workspaces: el state se separa por
  directorio y por key de S3.
- `environments/dev` se usa ahora. `prod` se agrega más adelante clonando el root de dev con su
  propia key `prod/terraform.tfstate`.
- Los `terraform.tfvars` reales, el state local del bootstrap y los planes `*.tfplan` están
  ignorados por git; se versionan los `.example`, el `.gitignore` y los `.terraform.lock.hcl`.
- El state del bootstrap es local (`bootstrap/state/terraform.tfstate`, ignorado) porque el bucket
  que crea todavía no existe.

## State remoto

| Entorno | Bucket | Key |
|---|---|---|
| dev | `afperdomocorp-products-launcher-tfstate` | `dev/terraform.tfstate` |
| prod (a futuro) | `afperdomocorp-products-launcher-tfstate` | `prod/terraform.tfstate` |

Configuración:

- Bucket S3 dedicado al proyecto con versioning, SSE, Block Public Access y policy que rechaza
  tráfico sin TLS.
- `encrypt = true` y `use_lockfile = true` (requiere Terraform >= 1.11; no usa DynamoDB).
- El state se trata como sensible: puede contener valores derivados de secretos.
- `prevent_destroy = true` en el bucket de state.
- Bootstrap separado: el bucket no se gestiona con el state que contiene.

## Bootstrap del state

Solo la primera vez. Crea `afperdomocorp-products-launcher-tfstate` con state local:

```bash
eval "$(aws configure export-credentials --format env)"
make tf-bootstrap-plan
terraform -chdir=infra/terraform/bootstrap/state show bootstrap.tfplan
make tf-bootstrap-apply
```

Detalle y variables: [`bootstrap/state/README.md`](bootstrap/state/README.md).

## Comandos

### Globales

```bash
make tf-fmt           # formatea .tf y .tfvars de todo infra/terraform
make tf-fmt-check     # verifica formato sin escribir (CI)
make tf-validate      # init -backend=false + validate de bootstrap y entornos existentes
```

### Bootstrap

```bash
make tf-bootstrap-plan   # copia terraform.tfvars si falta + init + plan
make tf-bootstrap-apply  # aplica bootstrap.tfplan (lo borra al terminar)
```

### Por entorno: dev

```bash
make tf-init-dev             # crea terraform.tfvars si falta + init del backend remoto
make tf-init-reconfigure-dev # re-init tras cambiar backend.tf (no migra state)
make tf-plan-dev             # init + genera dev.tfplan (no aplica nada)
make tf-apply-dev            # aplica dev.tfplan y lo borra
make tf-output-dev           # muestra outputs de dev
make tf-destroy-dev          # destruye dev (exige CONFIRM=dev)
```

### Túnel local (dev)

```bash
make tunnel   # abre cloudflared hacia http://localhost:3000 e indica dónde pegar la URL
```

La URL que imprime cloudflared se pega en `backend_api_url` de
`infra/terraform/environments/dev/terraform.tfvars` (sin `/api`) y luego se corren
`make tf-plan-dev` y `make tf-apply-dev`. Si la URL cambia, repetir esos pasos.

### Por entorno: prod (pendiente de crear el root `environments/prod`)

Los targets `tf-init-prod`, `tf-plan-prod`, `tf-apply-prod`, `tf-output-prod` y `tf-destroy-prod`
existen separados de dev. El directorio `environments/prod` todavía no se crea; los targets avisan
si falta. `tf-destroy-prod` exige `CONFIRM=prod`.

Los `tf-bootstrap-plan` y `tf-plan-*` requieren credenciales AWS. `tf-apply-*` aplica exactamente
el plan guardado; primero corré el `tf-plan-*` correspondiente. `tf-destroy-*` pide confirmación
adicional (`CONFIRM=<entorno>`).

## Credenciales

Terraform usa las credenciales temporales de AWS CLI:

```bash
eval "$(aws configure export-credentials --format env)"
aws sts get-caller-identity
```

No se guardan access keys en el repositorio. El provider usa `allowed_account_ids` para evitar
aplicar en la cuenta equivocada.

## Estado por fases

- **Fase 1:** bootstrap del state remoto, root `environments/dev` con provider y tags, comandos de
  Makefile y documentación.
- **Fase 2:** bucket S3 de uploads en `modules/image-processing` con CORS y lectura pública
  acotada a `users/*`; outputs `bucket_name`, `bucket_arn` y `bucket_url` en dev.
- **Fase 3 (actual):** cola SQS + DLQ, notificación S3 de originales `users/*-original.*`,
  Lambda Node.js 22 ARM64 con `sharp` que genera WebP 256×256, callback al backend con
  `X-Internal-Api-Key`, IAM acotado, log group/métricas y alarmas/SNS.
- **Fase 4+:** backend (presigned + callback), frontend y cierre.
