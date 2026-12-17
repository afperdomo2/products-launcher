# ==============================================================================
# Makefile — products-launcher
# ==============================================================================
# Orquestador de comandos del monorepo NestJS + Vue:
#   - apps/     microservicios (auth-ms, client-gateway, orders-ms, payments-ms, products-ms)
#   - libs/     librerías compartidas (common, config, nats)
#   - frontend/ SPA Vue 3 + Vite
#
# Flujo de desarrollo: apps nativas en el host + infraestructura en Docker
# (docker-compose.dev.yaml levanta NATS y un PostgreSQL con 3 bases: orders_db,
# products_db y auth_db).
#
# Uso rápido:
#   make help                       # Lista todos los comandos disponibles
#   make setup                      # Prepara el entorno local
#   make infra-up                   # Levanta NATS y PostgreSQL (Docker)
#   make dev-client-gateway         # Inicia un servicio en watch (host)
#   make dev                        # Inicia todos los servicios + frontend en paralelo
#
# Variables sobreescribibles desde la línea de comandos:
#   make infra-logs SERVICE=nats-server   # Servicio de infra para logs
#   make <target> PNPM=pnpm@10            # Binario/versión de pnpm a utilizar
#   make <target> DOCKER_COMPOSE="docker-compose"
#   make db-orders-migrate-deploy ORDERS_DATABASE_URL="postgresql://..."
#   make db-products-migrate-deploy PRODUCTS_DATABASE_URL="postgresql://..."
#   make db-auth-migrate-deploy AUTH_DATABASE_URL="postgresql://..."
#   make test-file FILE=apps/.../archivo.spec.ts
# ==============================================================================

SHELL := /bin/bash
.DEFAULT_GOAL := help

# ------------------------------------------------------------------------------
# Variables configurables
# ------------------------------------------------------------------------------
PNPM ?= pnpm
DOCKER_COMPOSE ?= docker compose

# docker-compose.dev.yaml contiene solo infraestructura local (NATS + DBs)
DEV_COMPOSE := $(DOCKER_COMPOSE) -f docker-compose.dev.yaml

# Servicio puntual para logs de infraestructura (vacío = todos)
SERVICE ?=

# Microservicios NestJS del workspace
SERVICES := auth-ms client-gateway orders-ms payments-ms products-ms

# Bases locales por defecto para los targets Prisma (alineadas con
# docker-compose.dev.yaml). Se pueden sobreescribir por línea de comandos.
ORDERS_DATABASE_URL ?= postgresql://orders_app:123456@localhost:5432/orders_db?schema=public
PRODUCTS_DATABASE_URL ?= postgresql://products_app:123456@localhost:5432/products_db?schema=public
AUTH_DATABASE_URL ?= postgresql://auth_app:123456@localhost:5432/auth_db?schema=public

# Terraform: infraestructura AWS en infra/terraform. Cada entorno es un root
# module independiente con su propia key de state en S3 (sin workspaces).
TF ?= terraform
TF_DIR := infra/terraform
TF_BOOTSTRAP := $(TF_DIR)/bootstrap/state
TF_DEV := $(TF_DIR)/environments/dev
TF_PROD := $(TF_DIR)/environments/prod

# Túnel local para que la Lambda de AWS llame al client-gateway en dev.
CLOUDFLARED ?= $(shell command -v cloudflared 2>/dev/null || echo $(HOME)/bin/cloudflared)
GATEWAY_PORT ?= 3000


# ==============================================================================
# AYUDA
# ==============================================================================

##@ Ayuda

help: ## Muestra esta ayuda agrupada por secciones
	@awk 'BEGIN { \
		FS = ":.*## "; \
		printf "\n\033[1mUso:\033[0m make \033[36m<target>\033[0m [VARIABLE=valor]\n"; \
	} \
	/^##@/ { printf "\n\033[1;33m%s\033[0m\n", substr($$0, 5) } \
	/^[a-zA-Z0-9_.-]+:.*## / { printf "  \033[36m%-32s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)
	@echo ""


# ==============================================================================
# ENTORNO Y DEPENDENCIAS
# ==============================================================================

##@ Entorno y dependencias

env-dev: ## Crea .env y frontend/.env desde sus .example (no sobrescribe si existen)
	@if [ -f .env ]; then \
		echo "✔ .env ya existe; no se sobrescribe"; \
	else \
		cp .env.example .env; \
		echo "✔ .env creado desde .env.example"; \
	fi
	@if [ -f frontend/.env ]; then \
		echo "✔ frontend/.env ya existe; no se sobrescribe"; \
	else \
		cp frontend/.env.example frontend/.env; \
		echo "✔ frontend/.env creado desde frontend/.env.example"; \
	fi

install: ## Instala dependencias del workspace con pnpm (lockfile estricto)
	$(PNPM) install --frozen-lockfile

setup: env-dev install prisma-generate ## Prepara el entorno local (.env + dependencias + Prisma)
	@echo "✔ Entorno de desarrollo listo"
	@echo "  Siguientes pasos:"
	@echo "    make infra-up"
	@echo "    make db-migrate-deploy"


# ==============================================================================
# INFRAESTRUCTURA LOCAL (Docker)
# ==============================================================================
# docker-compose.dev.yaml contiene solo dependencias con estado:
#   NATS y PostgreSQL (orders_db, products_db y auth_db en una sola instancia).
# Las apps corren nativas en el host con hot reload (dev-* / frontend-dev / dev).
# ==============================================================================

##@ Infraestructura local (Docker)

infra-up: ## Levanta NATS y PostgreSQL local (3 bases) en segundo plano
	$(DEV_COMPOSE) up -d

infra-down: ## Detiene y elimina la infraestructura local (conserva volúmenes)
	$(DEV_COMPOSE) down

infra-down-v: ## Detiene la infraestructura local y borra sus volúmenes (borra datos)
	$(DEV_COMPOSE) down -v

infra-ps: ## Lista el estado de los contenedores de infraestructura
	$(DEV_COMPOSE) ps

infra-logs: ## Muestra logs de la infraestructura (SERVICE opcional: make infra-logs SERVICE=nats-server)
	$(DEV_COMPOSE) logs -f $(SERVICE)


# ==============================================================================
# DESARROLLO LOCAL (apps nativas en host + infraestructura Docker)
# ==============================================================================
# Requiere la infraestructura local levantada: make infra-up
# Los scripts de package.json fijan PORT y DATABASE_URL locales por defecto
# para cada servicio (sobreescribibles exportando esas variables en la shell).
# ==============================================================================

##@ Desarrollo local (apps nativas + infra Docker)

dev: ## Inicia todos los servicios y el frontend en paralelo (requiere make infra-up)
	$(PNPM) dev

dev-auth-ms: ## Inicia auth-ms en modo watch (requiere make infra-up)
	$(PNPM) start:dev:auth-ms

dev-client-gateway: ## Inicia client-gateway en modo watch (requiere make infra-up)
	$(PNPM) start:dev:client-gateway

dev-orders-ms: ## Inicia orders-ms en modo watch (requiere make infra-up)
	$(PNPM) start:dev:orders-ms

dev-payments-ms: ## Inicia payments-ms en modo watch (requiere make infra-up)
	$(PNPM) start:dev:payments-ms

dev-products-ms: ## Inicia products-ms en modo watch (requiere make infra-up)
	$(PNPM) start:dev:products-ms

frontend-dev: ## Inicia el frontend Vue con Vite en modo desarrollo (puerto 3010)
	$(PNPM) frontend:dev

frontend-build: ## Compila el frontend para producción
	$(PNPM) frontend:build

frontend-preview: ## Sirve localmente el build de producción del frontend
	$(PNPM) --filter frontend preview

build: build-all ## Alias de build-all (compila todos los microservicios)

build-all: ## Compila todos los microservicios NestJS
	@for svc in $(SERVICES); do \
		echo "▶ Compilando $$svc..."; \
		$(PNPM) build:$$svc || exit 1; \
	done
	@echo "✔ Compilación completa"

build-auth-ms: ## Compila auth-ms
	$(PNPM) build:auth-ms

build-client-gateway: ## Compila client-gateway
	$(PNPM) build:client-gateway

build-orders-ms: ## Compila orders-ms
	$(PNPM) build:orders-ms

build-payments-ms: ## Compila payments-ms
	$(PNPM) build:payments-ms

build-products-ms: ## Compila products-ms
	$(PNPM) build:products-ms


# ==============================================================================
# CALIDAD Y PRUEBAS
# ==============================================================================

##@ Calidad y pruebas

lint: ## Ejecuta ESLint con --fix sobre apps/ y libs/
	$(PNPM) lint

format: ## Ejecuta Prettier sobre apps/ y libs/
	$(PNPM) format

frontend-lint: ## Ejecuta ESLint con --fix sobre el frontend
	$(PNPM) --filter frontend lint

frontend-format: ## Ejecuta Prettier sobre el frontend
	$(PNPM) --filter frontend format

test: ## Ejecuta todos los tests unitarios
	$(PNPM) test

test-watch: ## Ejecuta los tests en modo watch
	$(PNPM) test:watch

test-cov: ## Ejecuta los tests generando cobertura y valida el umbral
	$(PNPM) test:cov

test-file: ## Ejecuta un test puntual (usar: make test-file FILE=ruta/archivo.spec.ts)
	@if [ -z "$(FILE)" ]; then \
		echo "✖ Debes indicar el archivo. Ej.: make test-file FILE=apps/products-ms/src/products/products.service.spec.ts"; \
		exit 1; \
	fi
	$(PNPM) test -- $(FILE)


# ==============================================================================
# BASE DE DATOS (Prisma)
# ==============================================================================
# Nota: orders-ms, products-ms y auth-ms usan Prisma + PostgreSQL con migraciones
# propias (up con migrate dev/deploy; rollback con forward-fix o migrate reset).
# Los targets de migración/studio usan por defecto las bases locales de
# docker-compose.dev.yaml (ORDERS/PRODUCTS/AUTH_DATABASE_URL) y se pueden
# sobreescribir por línea de comandos o desde el entorno.
# ==============================================================================

##@ Base de datos (Prisma)

prisma-generate: prisma-generate-orders-ms prisma-generate-products-ms prisma-generate-auth-ms ## Genera los clientes Prisma de orders-ms, products-ms y auth-ms
	@echo "✔ Clientes Prisma generados"

prisma-generate-orders-ms: ## Genera el cliente Prisma de orders-ms
	$(PNPM) exec prisma generate --schema=apps/orders-ms/prisma/schema.prisma

prisma-generate-products-ms: ## Genera el cliente Prisma de products-ms
	$(PNPM) exec prisma generate --schema=apps/products-ms/prisma/schema.prisma

prisma-generate-auth-ms: ## Genera el cliente Prisma de auth-ms
	$(PNPM) exec prisma generate --schema=apps/auth-ms/prisma/schema.prisma

db-migrate-deploy: db-orders-migrate-deploy db-products-migrate-deploy db-auth-migrate-deploy ## Aplica las migraciones pendientes de las 3 bases
	@echo "✔ Migraciones aplicadas en orders_db, products_db y auth_db"

db-orders-migrate-dev: ## Crea/aplica migraciones de orders-ms en desarrollo (PostgreSQL)
	DATABASE_URL="$(ORDERS_DATABASE_URL)" $(PNPM) exec prisma migrate dev --schema=apps/orders-ms/prisma/schema.prisma

db-orders-migrate-deploy: ## Aplica migraciones pendientes de orders-ms (PostgreSQL)
	DATABASE_URL="$(ORDERS_DATABASE_URL)" $(PNPM) exec prisma migrate deploy --schema=apps/orders-ms/prisma/schema.prisma

db-orders-migrate-status: ## Muestra el estado de migraciones de orders-ms
	DATABASE_URL="$(ORDERS_DATABASE_URL)" $(PNPM) exec prisma migrate status --schema=apps/orders-ms/prisma/schema.prisma

db-orders-migrate-reset: ## Borra y reaplica migraciones de orders-ms (dev, destructivo)
	DATABASE_URL="$(ORDERS_DATABASE_URL)" $(PNPM) exec prisma migrate reset --force --skip-seed --schema=apps/orders-ms/prisma/schema.prisma

db-orders-studio: ## Abre Prisma Studio para orders-ms
	DATABASE_URL="$(ORDERS_DATABASE_URL)" $(PNPM) exec prisma studio --schema=apps/orders-ms/prisma/schema.prisma

db-products-migrate-dev: ## Crea/aplica migraciones de products-ms en desarrollo (PostgreSQL)
	DATABASE_URL="$(PRODUCTS_DATABASE_URL)" $(PNPM) exec prisma migrate dev --schema=apps/products-ms/prisma/schema.prisma

db-products-migrate-deploy: ## Aplica migraciones pendientes de products-ms (PostgreSQL)
	DATABASE_URL="$(PRODUCTS_DATABASE_URL)" $(PNPM) exec prisma migrate deploy --schema=apps/products-ms/prisma/schema.prisma

db-products-migrate-status: ## Muestra el estado de migraciones de products-ms
	DATABASE_URL="$(PRODUCTS_DATABASE_URL)" $(PNPM) exec prisma migrate status --schema=apps/products-ms/prisma/schema.prisma

db-products-migrate-reset: ## Borra y reaplica migraciones de products-ms (dev, destructivo)
	DATABASE_URL="$(PRODUCTS_DATABASE_URL)" $(PNPM) exec prisma migrate reset --force --skip-seed --schema=apps/products-ms/prisma/schema.prisma

db-products-studio: ## Abre Prisma Studio para products-ms
	DATABASE_URL="$(PRODUCTS_DATABASE_URL)" $(PNPM) exec prisma studio --schema=apps/products-ms/prisma/schema.prisma

db-auth-migrate-dev: ## Crea/aplica migraciones de auth-ms en desarrollo (PostgreSQL)
	DATABASE_URL="$(AUTH_DATABASE_URL)" $(PNPM) exec prisma migrate dev --schema=apps/auth-ms/prisma/schema.prisma

db-auth-migrate-deploy: ## Aplica migraciones pendientes de auth-ms (PostgreSQL)
	DATABASE_URL="$(AUTH_DATABASE_URL)" $(PNPM) exec prisma migrate deploy --schema=apps/auth-ms/prisma/schema.prisma

db-auth-migrate-status: ## Muestra el estado de migraciones de auth-ms
	DATABASE_URL="$(AUTH_DATABASE_URL)" $(PNPM) exec prisma migrate status --schema=apps/auth-ms/prisma/schema.prisma

db-auth-migrate-reset: ## Borra y reaplica migraciones de auth-ms (dev, destructivo)
	DATABASE_URL="$(AUTH_DATABASE_URL)" $(PNPM) exec prisma migrate reset --force --skip-seed --schema=apps/auth-ms/prisma/schema.prisma

db-auth-studio: ## Abre Prisma Studio para auth-ms
	DATABASE_URL="$(AUTH_DATABASE_URL)" $(PNPM) exec prisma studio --schema=apps/auth-ms/prisma/schema.prisma


# ==============================================================================
# TERRAFORM (AWS)
# ==============================================================================
# Infraestructura AWS en infra/terraform. El state remoto vive en el bucket S3
# creado por bootstrap/state (se aplica una sola vez; su propio state es local).
# Los .tfvars reales, *.tfstate y *.tfplan están ignorados por Git; se versionan
# los .example y los .terraform.lock.hcl. Cada entorno tiene su propia key de
# state en S3: no se usan workspaces.
# ==============================================================================

##@ Terraform (global)

tf-fmt: ## Formatea todos los .tf y .tfvars de infra/terraform
	$(TF) fmt -recursive $(TF_DIR)

tf-fmt-check: ## Verifica formato Terraform sin modificar archivos (CI)
	$(TF) fmt -recursive -check -diff $(TF_DIR)

tf-validate: ## Init sin backend + validate de bootstrap y todos los entornos
	@for dir in $(TF_BOOTSTRAP) $(TF_DIR)/environments/*; do \
		[ -d "$$dir" ] || continue; \
		echo "== $$dir =="; \
		$(TF) -chdir="$$dir" init -backend=false -input=false >/dev/null || exit 1; \
		$(TF) -chdir="$$dir" validate || exit 1; \
	done

##@ Terraform — bootstrap (state remoto, se aplica una sola vez)

tf-bootstrap-plan: ## Planifica el bucket S3 del state remoto (crea tfvars si falta)
	@test -f $(TF_BOOTSTRAP)/terraform.tfvars || cp $(TF_BOOTSTRAP)/terraform.tfvars.example $(TF_BOOTSTRAP)/terraform.tfvars
	$(TF) -chdir=$(TF_BOOTSTRAP) init -input=false
	$(TF) -chdir=$(TF_BOOTSTRAP) plan -input=false -out=bootstrap.tfplan

tf-bootstrap-apply: ## Aplica bootstrap.tfplan y lo elimina (requiere make tf-bootstrap-plan)
	@test -f $(TF_BOOTSTRAP)/bootstrap.tfplan || { echo "Falta $(TF_BOOTSTRAP)/bootstrap.tfplan: corre make tf-bootstrap-plan" >&2; exit 1; }
	$(TF) -chdir=$(TF_BOOTSTRAP) apply -input=false bootstrap.tfplan
	@rm -f $(TF_BOOTSTRAP)/bootstrap.tfplan

##@ Terraform — dev

tf-init-dev: ## Inicializa backend remoto y providers de dev
	@test -f $(TF_DEV)/terraform.tfvars || cp $(TF_DEV)/terraform.tfvars.example $(TF_DEV)/terraform.tfvars
	$(TF) -chdir=$(TF_DEV) init -input=false

tf-init-reconfigure-dev: ## Re-inicializa dev tras cambiar backend.tf (no migra state)
	$(TF) -chdir=$(TF_DEV) init -input=false -reconfigure

tf-plan-dev: ## Genera dev.tfplan de dev sin aplicar cambios
	@test -f $(TF_DEV)/terraform.tfvars || cp $(TF_DEV)/terraform.tfvars.example $(TF_DEV)/terraform.tfvars
	$(TF) -chdir=$(TF_DEV) init -input=false
	$(TF) -chdir=$(TF_DEV) plan -input=false -out=dev.tfplan

tf-apply-dev: ## Aplica dev.tfplan guardado de dev y lo elimina (requiere make tf-plan-dev)
	@test -f $(TF_DEV)/dev.tfplan || { echo "Falta $(TF_DEV)/dev.tfplan: corre make tf-plan-dev primero." >&2; exit 1; }
	$(TF) -chdir=$(TF_DEV) apply -input=false dev.tfplan
	@rm -f $(TF_DEV)/dev.tfplan

tf-output-dev: ## Muestra los outputs de dev
	$(TF) -chdir=$(TF_DEV) output

tf-destroy-dev: ## Destruye los recursos de dev (exige CONFIRM=dev)
	@test "$(CONFIRM)" = "dev" || { echo "Usa: make tf-destroy-dev CONFIRM=dev" >&2; exit 1; }
	$(TF) -chdir=$(TF_DEV) destroy
	@rm -f $(TF_DEV)/dev.tfplan

##@ Terraform — prod (pendiente de crear environments/prod)

tf-init-prod: ## Inicializa backend remoto y providers de prod
	@test -d $(TF_PROD) || { echo "Todavía no existe $(TF_PROD); crear el root de prod antes de inicializar." >&2; exit 1; }
	@test -f $(TF_PROD)/terraform.tfvars || cp $(TF_PROD)/terraform.tfvars.example $(TF_PROD)/terraform.tfvars
	$(TF) -chdir=$(TF_PROD) init -input=false

tf-init-reconfigure-prod: ## Re-inicializa prod tras cambiar backend.tf (no migra state)
	@test -d $(TF_PROD) || { echo "Todavía no existe $(TF_PROD); crear el root de prod antes de inicializar." >&2; exit 1; }
	$(TF) -chdir=$(TF_PROD) init -input=false -reconfigure

tf-plan-prod: ## Genera prod.tfplan de prod sin aplicar cambios
	@test -d $(TF_PROD) || { echo "Todavía no existe $(TF_PROD); crear el root de prod antes de planificar." >&2; exit 1; }
	@test -f $(TF_PROD)/terraform.tfvars || cp $(TF_PROD)/terraform.tfvars.example $(TF_PROD)/terraform.tfvars
	$(TF) -chdir=$(TF_PROD) init -input=false
	$(TF) -chdir=$(TF_PROD) plan -input=false -out=prod.tfplan

tf-apply-prod: ## Aplica prod.tfplan guardado de prod (requiere make tf-plan-prod)
	@test -f $(TF_PROD)/prod.tfplan || { echo "Falta $(TF_PROD)/prod.tfplan: corre make tf-plan-prod primero." >&2; exit 1; }
	$(TF) -chdir=$(TF_PROD) apply -input=false prod.tfplan
	@rm -f $(TF_PROD)/prod.tfplan

tf-output-prod: ## Muestra los outputs de prod
	@test -d $(TF_PROD) || { echo "Todavía no existe $(TF_PROD); crear el root de prod antes de consultar outputs." >&2; exit 1; }
	$(TF) -chdir=$(TF_PROD) output

tf-destroy-prod: ## Destruye los recursos de prod (exige CONFIRM=prod)
	@test "$(CONFIRM)" = "prod" || { echo "Usa: make tf-destroy-prod CONFIRM=prod" >&2; exit 1; }
	@test -d $(TF_PROD) || { echo "Todavía no existe $(TF_PROD)." >&2; exit 1; }
	$(TF) -chdir=$(TF_PROD) destroy
	@rm -f $(TF_PROD)/prod.tfplan


# ==============================================================================
# TÚNEL LOCAL (callback de Lambda → client-gateway)
# ==============================================================================
# En dev la Lambda corre en AWS y necesita una URL pública HTTPS para llamar
# al gateway local (PATCH /api/internal/avatars/{id}/processed). cloudflared
# imprime una URL https://*.trycloudflare.com; hay que pegarla en
# infra/terraform/environments/dev/terraform.tfvars (backend_api_url) y aplicar
# Terraform. Si la URL cambia, repetir el proceso.
# ==============================================================================

##@ Túnel local (callback Lambda)

tunnel: ## Abre el túnel de cloudflared al gateway local (:3000) para el callback de la Lambda
	@command -v $(CLOUDFLARED) >/dev/null 2>&1 || { echo "✖ No se encontró $(CLOUDFLARED). Instalá cloudflared o pasá CLOUDFLARED=/ruta/a/cloudflared." >&2; exit 1; }
	@curl -fsS -m 2 http://localhost:$(GATEWAY_PORT)/api/auth/has-system-user >/dev/null 2>&1 \
		|| echo "AVISO: client-gateway no responde en :$(GATEWAY_PORT); levantá la app con make dev antes de subir fotos."
	@echo "1) Copiá la URL https://*.trycloudflare.com que imprime cloudflared."
	@echo "2) Pegala en $(TF_DEV)/terraform.tfvars como backend_api_url (SIN /api)."
	@echo "3) Corré: make tf-plan-dev && make tf-apply-dev (actualiza la Lambda con esa URL)."
	@echo "4) Si la URL del túnel cambia, repetí 2 y 3. Si el callback falla, el avatar queda PROCESSING hasta el reintento (90 s en dev)."
	$(CLOUDFLARED) tunnel --url http://localhost:$(GATEWAY_PORT)


# ==============================================================================
# LIMPIEZA
# ==============================================================================

##@ Limpieza

clean: ## Elimina artefactos de compilación (dist, coverage, frontend/dist)
	rm -rf dist coverage frontend/dist
	@echo "✔ Artefactos generados eliminados"

clean-deps: ## Elimina los node_modules del workspace (reinstalar con: make install)
	rm -rf node_modules apps/*/node_modules libs/*/node_modules frontend/node_modules
	@echo "✔ node_modules eliminados"

clean-all: clean clean-deps ## Ejecuta clean y clean-deps


# ==============================================================================
# PHONY
# ==============================================================================

.PHONY: help \
	env-dev install setup \
	infra-up infra-down infra-down-v infra-ps infra-logs \
	dev dev-auth-ms dev-client-gateway dev-orders-ms dev-payments-ms dev-products-ms \
	frontend-dev frontend-build frontend-preview \
	build build-all build-auth-ms build-client-gateway build-orders-ms build-payments-ms build-products-ms \
	lint format frontend-lint frontend-format test test-watch test-cov test-file \
	prisma-generate prisma-generate-orders-ms prisma-generate-products-ms prisma-generate-auth-ms \
	db-migrate-deploy \
	db-orders-migrate-dev db-orders-migrate-deploy db-orders-migrate-status db-orders-migrate-reset db-orders-studio \
	db-products-migrate-dev db-products-migrate-deploy db-products-migrate-status db-products-migrate-reset db-products-studio \
	db-auth-migrate-dev db-auth-migrate-deploy db-auth-migrate-status db-auth-migrate-reset db-auth-studio \
	tf-fmt tf-fmt-check tf-validate \
	tf-bootstrap-plan tf-bootstrap-apply \
	tf-init-dev tf-init-reconfigure-dev tf-plan-dev tf-apply-dev tf-output-dev tf-destroy-dev \
	tf-init-prod tf-init-reconfigure-prod tf-plan-prod tf-apply-prod tf-output-prod tf-destroy-prod \
	tunnel \
	clean clean-deps clean-all
