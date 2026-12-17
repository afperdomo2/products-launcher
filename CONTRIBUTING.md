# Cómo contribuir

Gracias por sumarte a **products-launcher**. Este documento explica cómo preparar el entorno,
qué convenciones seguir y qué esperar del proceso de revisión.

## Antes de empezar

- Leé [`AGENTS.md`](AGENTS.md) (resumen operativo del monorepo) y [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
  (componentes, patrones NATS, contratos de variables).
- Revisá [`docs/adr/`](docs/adr/README.md) para entender por qué el proyecto está armado así.
- Para incidentes o dudas operativas, consultá [`RUNBOOK.md`](RUNBOOK.md).

## Entorno local

Requisitos: Node `20.14.0`, pnpm `10.30.3` y Docker + Docker Compose. Todos los comandos se ejecutan
desde la raíz del repo.

```sh
make setup                      # .env + frontend/.env + pnpm install + clientes Prisma
make infra-up                   # NATS y PostgreSQL (3 bases) en Docker
make db-migrate-deploy          # migraciones de orders-ms, products-ms y auth-ms
make dev                        # 5 microservicios + frontend en watch
```

En `.env` completá manualmente las credenciales de PayPal (`PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`). La
sesión por cookie tiene defaults y variables opcionales (`SESSION_TTL_DAYS`, `SESSION_MAX_DAYS`, `COOKIE_SECURE`). **Nunca** commitees `.env`, `frontend/.env` ni secretos reales.

## Flujo de trabajo

1. Creá una rama desde `main` con un nombre descriptivo:
   `feat/<tema>`, `fix/<tema>`, `docs/<tema>`, `refactor/<tema>` o `chore/<tema>`.
2. Hacé cambios chicos y enfocados; un PR idealmente resuelve un solo problema.
3. Antes de abrir el PR, validá localmente:

   ```sh
   make lint             # ESLint --fix sobre apps/ y libs/
   make format           # Prettier
   make build            # compila los 5 microservicios (o make build-<app>)
   make frontend-build   # vue-tsc && vite build
   make test             # Jest (tests unitarios con mocks; no requieren infra)
   make test-cov         # Jest + cobertura + umbral (falla si baja de 95/90/90/95)
   ```

   También podés usar `pnpm lint`, `pnpm format`, `pnpm build:<app>` y `pnpm test -- <ruta.spec.ts>`.
4. Abrí el Pull Request contra `main` y borrá la rama después del merge. El workflow
   `Backend CI` (`.github/workflows/backend-ci.yml`) ejecuta los tests unitarios con cobertura
   (falla si no se cumple el umbral de `jest.config.js`) al abrir/actualizar el PR y al integrar
   cambios de backend a `main`; publica la cobertura en Codecov con OIDC.

## Commits y código

- Mensajes de commit con prefijo tipo Conventional Commits, en español, como el historial actual:
  `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `chore: ...`.
- Seguí las convenciones de `AGENTS.md`: Prettier (comillas simples, trailing commas), ESLint,
  DTOs con `class-validator`/`class-transformer`, `RpcException` en microservicios y
  `RpcCustomExceptionFilter` en el gateway, logging con `Logger`.
- No agregues flags estrictos de TypeScript ni reorganices imports fuera de lo necesario.
- Si agregás lógica de negocio o corregís un bug, sumá tests `*.spec.ts` bajo `apps/` o `libs/`.
- Si cambia el contrato de variables de entorno, actualizá `.env.example`, `frontend/.env.example`,
  `README.md` y `docs/ARCHITECTURE.md`.
- Si agregás o cambiás un mensaje/evento NATS, documentalo en `docs/ARCHITECTURE.md`.
- Si cambiás el flujo de desarrollo, builds o puertos, actualizá `Makefile`, `AGENTS.md` y `README.md`.

## Decisiones técnicas (ADR)

Si tu cambio implica una decisión de arquitectura relevante (nuevo servicio, cambio de transporte,
de base de datos, de estrategia de despliegue, etc.):

1. Copiá la plantilla de [`docs/adr/README.md`](docs/adr/README.md).
2. Creá `docs/adr/NNNN-titulo-corto.md` con el siguiente número libre.
3. Dejalo con estado **Propuesta** en el PR; al aprobarse el PR pasa a **Aceptada**.

Cambios operativos nuevos (síntomas, recuperación, comandos) van también en `RUNBOOK.md`.

## Checklist del Pull Request

- [ ] Descripción con **qué** cambia, **por qué** y **cómo probarlo**.
- [ ] `make lint` y `make build` pasan; `make frontend-build` si tocaste el frontend.
- [ ] Tests agregados o actualizados cuando corresponde (y pasan).
- [ ] Documentación actualizada (README / ARCHITECTURE / RUNBOOK / ADR) si aplica.
- [ ] Sin secretos, `.env`, datos locales ni artefactos generados en el diff.
- [ ] Cambios de base de datos incluyen migración y están probados localmente.

## Qué esperar del proceso

- Una persona mantenedora revisa el PR y puede pedir cambios o hacer preguntas; no hay SLA formal,
  pero se intenta responder en pocos días hábiles.
- Para mergear hace falta al menos **una aprobación** y que los checks pasen. Hoy no hay CI
  automatizado: quien revisa verifica que se corrieron los comandos de la checklist; cuando se
  agregue CI, sus checks serán obligatorios.
- El merge es tipo **squash** para mantener un historial lineal en `main`.
- Los PRs con cambios grandes o decisiones abiertas conviene discutirlos antes en un issue.
- Al mergear, la rama se elimina. Los cambios de infraestructura/despliegue se documentan y
  anuncian antes de aplicarse en un entorno compartido.
