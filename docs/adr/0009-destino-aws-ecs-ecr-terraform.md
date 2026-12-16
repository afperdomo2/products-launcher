# 0009 — Destino AWS con ECS + ECR + Terraform

- **Estado:** Propuesta
- **Fecha:** 2026-12-16

## Contexto

El repo ya tiene imágenes de producción (`Dockerfile.prod`) pero todavía no hay infraestructura de
despliegue para staging/producción. Se necesita un destino que respete la arquitectura actual
(servicios NATS internos, gateway/pagos/frontend HTTP) y permita entornos reproducibles.

## Decisión

Desplegar en **AWS ECS** (Fargate o EC2, a decidir) con imágenes en **ECR** (una por servicio, tags
inmutables por SHA) y toda la infraestructura definida en **Terraform**: red/VPC, ALB, ECR, ECS,
IAM, Secrets Manager/SSM, RDS PostgreSQL, MongoDB gestionado, NATS en ECS o gestionado, DNS/TLS y
alarmas. Solo `frontend`, `client-gateway` y `payments-ms` se exponen por ALB; los demás servicios
son internos y se resuelven por Service Connect/Cloud Map. Los secretos y variables se inyectan por
task definition, nunca vía `.env` en la imagen.

## Consecuencias

- Es un objetivo, **no está implementado**: no hay código Terraform ni pipeline todavía.
- Antes de production quedan pendientes: endpoints `/health` para ALB/ECS; mover `prisma migrate
  deploy` de `orders-ms` a una task one-off; persistencia de `products-ms` (EFS o base gestionada);
  definir MongoDB/NATS gestionados; estrategia de `VITE_PAYMENTS_URL` (imagen por entorno o config
  runtime); resolver `client-gateway` por Service Connect desde Nginx; y observabilidad (CloudWatch).
- Las imágenes construidas hoy deben respetar estas reglas para no generar deuda al migrar.
