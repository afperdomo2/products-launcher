# Módulo `image-processing`

Recursos AWS para subir y procesar imágenes de la aplicación. Por ahora (Fase 2) crea el bucket
S3 de uploads; las fases siguientes agregan SQS, DLQ, Lambda de conversión a WebP, IAM y alarmas.

## Qué crea

| Recurso | Detalle |
|---|---|
| **S3** | Bucket `${org_name}-${project_name}-${environment}-uploads` |
| Ownership | `BucketOwnerEnforced` (ACLs deshabilitadas) |
| Block Public Access | ACLs públicas bloqueadas; bucket policy permitida (lectura pública acotada) |
| Cifrado | SSE-S3 (`AES256`) |
| CORS | Orígenes de `allowed_origins`, métodos `GET`, `HEAD`, `PUT`, header `ETag` |
| Policy | `s3:GetObject` público **solo** en `users/*` y deny de `s3:*` sin TLS |
| Protección | `force_destroy` configurable; `true` en dev |

## Prefijos

- `users/*`: avatares de usuarios. Lectura pública por URL, escritura solo con URL prefirmada o
  desde la Lambda.
- `products/*`: reservado para fotos de productos en una fase posterior. La policy pública se
  ampliará cuando exista ese flujo; no se recrea el bucket.

## Variables

| Variable | Tipo | Obligatoria | Descripción |
|---|---|---|---|
| `org_name` | string | Sí | Prefijo de organización del bucket |
| `project_name` | string | Sí | Prefijo de proyecto del bucket |
| `environment` | string | Sí | `dev` o `prod` |
| `allowed_origins` | list(string) | Sí | Orígenes CORS del navegador (no vacío) |
| `force_destroy` | bool | No (`false`) | Permite destruir el bucket con objetos; usar solo en dev |

## Outputs

| Output | Descripción |
|---|---|
| `bucket_name` | Nombre del bucket |
| `bucket_arn` | ARN del bucket |
| `bucket_url` | URL HTTPS regional del bucket |

## Referencias

- [`../../README.md`](../../README.md) — Terraform del proyecto.
- [`../../environments/dev/README.md`](../../environments/dev/README.md) — uso en dev.
