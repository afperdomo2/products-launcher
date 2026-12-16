# 0009 — Destino AWS con ECS + ECR + Terraform

- **Estado:** Propuesta
- **Fecha:** 2026-12-16

## Contexto

El repo ya tiene imágenes de producción (`Dockerfile.prod`) pero todavía no hay infraestructura de
despliegue para staging/producción. Se necesita un destino que respete la arquitectura actual
(servicios NATS internos, gateway/frontend HTTP; ver ADR 0011) y permita entornos reproducibles.

## Decisión

Desplegar en **AWS ECS** (Fargate o EC2, a decidir) con imágenes en **ECR** (una por servicio, tags
inmutables por SHA) y toda la infraestructura definida en **Terraform**: red/VPC, ALB, ECR, ECS,
IAM, Secrets Manager/SSM, una instancia RDS PostgreSQL con 3 bases (`orders_db`, `products_db`,
`auth_db`), NATS en ECS o gestionado, DNS/TLS y alarmas. Solo `frontend` y `client-gateway` se
exponen por ALB; los demás servicios (incluido `payments-ms`) son internos y se resuelven por
Service Connect/Cloud Map. Los secretos y variables se inyectan por task definition, nunca vía
`.env` en la imagen.

## Consecuencias

- Es un objetivo, **no está implementado**: no hay código Terraform ni pipeline todavía.
- Antes de producción quedan pendientes: endpoints `/health` para ALB/ECS; mover `prisma migrate
  deploy` de `orders-ms`, `products-ms` y `auth-ms` a una task one-off; crear la instancia RDS
  PostgreSQL con las 3 bases; definir NATS gestionado; resolver `client-gateway` por Service Connect
  desde Nginx; y observabilidad (CloudWatch). Para el lab, borrar RDS/ECS/ALB/ECR al terminar
  (detener RDS se reinicia a los 7 días). La estrategia de `VITE_PAYMENTS_URL` quedó resuelta por el
  ADR 0011 (se eliminó).
- Las imágenes construidas hoy deben respetar estas reglas para no generar deuda al migrar.
