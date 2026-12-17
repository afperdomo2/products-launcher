# 0013 — Avatares en S3 con presigned URLs y procesamiento WebP en Lambda

- **Estado:** Aceptada
- **Fecha:** 2026-12-17
- **Relacionado:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md), `infra/terraform/modules/image-processing/`, `apps/auth-ms/src/modules/avatars/`, `frontend/src/components/profile/AvatarUploadForm.vue`

## Contexto

Cada usuario necesita una foto de perfil. El navegador no debe recibir credenciales AWS, el backend no
debería transportar binarios y la imagen mostrada debe ser liviana (WebP) para no cargar el original en
cada vista. En desarrollo la aplicación corre en local, pero el procesamiento de imágenes vive en AWS
(Terraform dev); la Lambda necesita una URL pública para avisar al backend. Además, el callback puede
llegar antes de que el frontend confirme la subida o perderse si el túnel está caído.

## Decisión

- **Un bucket S3 por entorno compartido por tipo de asset**, con prefijos `users/*` (avatares) y
  `products/*` (reservado para fotos de productos). Lectura pública solo en `users/*`; escritura siempre
  por URL prefirmada o por la Lambda.
- **Presigned PUT firmado con `Content-Type`** (`POST /api/users/me/avatar/presigned`), `PUT` directo
  del navegador a S3 (sin cookies, sin JWT, sin CSRF) y confirmación posterior
  (`POST /api/users/me/avatar/confirm`) que valida con `HeadObject` existencia, tamaño ≤ 5 MB y tipo.
- **Una sola variante liviana** (`users/{userId}/img-{avatarId}-avatar.webp`, 256×256, `sharp`, `fit:
  cover`, `.rotate()`, calidad configurable). A diferencia de las fotos de producto de Bodegatech
  (`thumb` 200 px + `medium` 800 px), un avatar se muestra a 28–72 px y no necesita dos tamaños.
- **Procesamiento asíncrono** vía S3 → SQS (+ DLQ) → Lambda y callback interno
  `PATCH /api/internal/avatars/{avatarId}/processed` con `X-Internal-Api-Key` (ruta `@Public` en el
  gateway, sin sesión ni CSRF, protegida por `InternalApiKeyGuard`).
- **Reconciliación contra S3** para cubrir fallas del callback:
  - `confirm` comprueba si el WebP ya existe y marca `READY` si la Lambda se adelantó;
  - `POST /api/users/me/avatar/refresh` (sesión + CSRF) permite al botón “Actualizar estado” reconciliar
    un avatar `PROCESSING` contra S3 sin depender de SQS/DLQ.
- **Dev con túnel**: `make tunnel` abre `cloudflared` hacia `client-gateway`; su URL se pega en
  `backend_api_url` de `environments/dev/terraform.tfvars` y se aplica con Terraform. El
  `visibility_timeout` de SQS es 90 s en dev y 360 s en prod.

## Alternativas consideradas

| Alternativa | Pros | Contras | Por qué no |
| --- | --- | --- | --- |
| Subida multipart al backend | El backend valida el binario | Consume memoria/ancho de banda y acopla el gateway al almacenamiento | El navegador puede subir directo a S3 con URL firmada |
| Bucket público de escritura | Trivial | Cualquiera puede escribir/borrar | Riesgo inaceptable |
| Procesar en el backend con `sharp` al confirmar | Sin Lambda ni túnel en dev | Carga CPU/RAM en el microservicio y no reutiliza el pipeline para productos | Se eligió Lambda/SQS como Bodegatech |
| Dos variantes WebP (thumb + medium) | Más flexibilidad de tamaños | Más keys, más código y no hay caso de uso para avatares | Un avatar solo se muestra pequeño |
| Un bucket por tipo de asset | Aislamiento de permisos | Duplica bucket, CORS, policies y módulo | Prefijos con IAM/policy acotados alcanzan y simplifican |

## Consecuencias

- **Positivas:** el backend no transporta imágenes; credenciales AWS solo en servidor/Lambda; los
  archivos se procesan a WebP liviano; si se pierde el callback, la reconciliación contra S3 recupera
  el estado; `products/*` se agrega sin recrear el bucket.
- **Negativas / deuda asumida:** en dev el callback depende de un túnel `trycloudflare` que cambia de
  URL al reiniciar; el state de Terraform contiene `internal_api_key` en el environment de la Lambda
  (cifrado en S3); el límite de 5 MB se valida en el cliente y en `confirm` (no impide un `PUT` mayor,
  pero sí que quede confirmado); los objetos viejos se borran best-effort; solo existe entorno `dev` de
  Terraform y la app aún no está desplegada en ECS.
- **Futuro:** fotos de productos usarán `products/*` con su propia notification/IAM/policy y variantes
  `thumb`/`medium`; la reconciliación puede extenderse a un reprocesamiento explícito.
