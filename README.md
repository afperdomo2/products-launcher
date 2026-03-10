# 🚀 Products Launcher

## 1. Configurar el proyecto

### 1.1 Variables de entorno

**Desarrollo:** crear `.env` con base en `.env.example`

```sh
cp .env.example .env
```

**Producción:** crear `.env.production` con base en `.env.production.example`

```sh
cp .env.production.example .env.production
```

## 2. 🐳 Docker

Construir los entornos

### 🚀Development

**Construir las imágenes**

```sh
docker compose -f docker-compose.dev.yaml build
```

**Ejecutar los contenedores**

```sh
docker compose -f docker-compose.dev.yaml up
```

**Construir e inmediatamente ejecutar (en un solo comando)**

```sh
docker compose -f docker-compose.dev.yaml up --build
```

### 📦 Production

#### 1. Variables de entorno

Copiar la plantilla y completar los valores reales:

```sh
cp .env.production.example .env.production
```

Variables críticas a editar antes de desplegar:

| Variable                             | Descripción                                                       |
| ------------------------------------ | ----------------------------------------------------------------- |
| `JWT_SECRET`                         | Generar con `openssl rand -hex 32`                                |
| `MONGO_INITDB_ROOT_PASSWORD`         | Contraseña segura para MongoDB                                    |
| `POSTGRES_PASSWORD`                  | Contraseña segura para PostgreSQL                                 |
| `USERS_MS_DATABASE_URL`              | Debe coincidir con usuario/contraseña de Mongo                    |
| `ORDERS_MS_DATABASE_URL`             | Debe coincidir con usuario/contraseña de Postgres                 |
| `PAYMENTS_MS_BASE_URL`               | URL pública HTTPS del servidor (necesaria para webhook de PayPal) |
| `FRONTEND_RETURN_URL`                | URL del frontend tras pago exitoso                                |
| `FRONTEND_CANCEL_URL`                | URL del frontend tras cancelar pago                               |
| `PAYPAL_CLIENT_ID` / `PAYPAL_SECRET` | Credenciales de la app en PayPal Developer                        |
| `VITE_PAYMENTS_URL`                  | URL pública de payments-ms accesible desde el browser             |

> **Nota:** `PAYMENTS_MS_BASE_URL` requiere HTTPS accesible desde internet para recibir
> el webhook de PayPal. En desarrollo local se puede usar [ngrok](https://ngrok.com/).

> **Importante — variables `VITE_*`:** Las variables con prefijo `VITE_` son **build-time**:
> Vite las embebe en el bundle de JavaScript al construir la imagen. No se leen en runtime.
> Si cambia el valor de `VITE_PAYMENTS_URL` (por ejemplo, al mover el servidor a otro dominio),
> es necesario **rebuildar la imagen del frontend**:
>
> ```sh
> docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d frontend
> ```

#### 2. Construir y ejecutar

**Construir las imágenes y levantar en segundo plano:**

```sh
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d
```

**Solo construir las imágenes:**

```sh
docker compose -f docker-compose.prod.yaml --env-file .env.production build
```

**Ver logs en tiempo real:**

```sh
docker compose -f docker-compose.prod.yaml --env-file .env.production logs -f
```

**Ver logs de un servicio específico:**

```sh
docker compose -f docker-compose.prod.yaml --env-file .env.production logs -f orders-ms
```

**Detener los contenedores (mantiene volúmenes y datos):**

```sh
docker compose -f docker-compose.prod.yaml --env-file .env.production down
```

**Detener y eliminar volúmenes (borra todos los datos):**

```sh
docker compose -f docker-compose.prod.yaml --env-file .env.production down -v
```

#### 3. Puertos expuestos en producción

| Puerto | Servicio                            |
| ------ | ----------------------------------- |
| `80`   | Frontend (Vue 3 + Nginx)            |
| `3000` | Client Gateway (API REST)           |
| `3003` | Payments MS (REST — acceso directo) |

El resto de servicios (NATS, bases de datos, microservicios internos) solo son accesibles dentro de la red interna de Docker.

> **Nota:** `payments-ms` se expone directamente al host porque es una aplicación híbrida (REST + NATS). El frontend lo llama en el puerto 3003 usando `VITE_PAYMENTS_URL`, sin pasar por el client-gateway.

#### 4. Migraciones de base de datos

Las migraciones de PostgreSQL (`orders-ms`) se ejecutan **automáticamente** al iniciar el contenedor vía `prisma migrate deploy`. No es necesario correrlas manualmente.

Para `products-ms` (SQLite), la base de datos se inicializa automáticamente en el primer arranque y se persiste en el volumen `products_data`.

#### 5. Redesplegar un servicio individual

Cuando solo hay cambios en un microservicio, no es necesario rebuildar todo el stack. Usá el nombre del servicio como argumento:

```sh
# Sintaxis general
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d <servicio>
```

**Ejemplos por servicio:**

```sh
# Frontend (Vue 3 + Nginx)
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d frontend

# Client Gateway
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d client-gateway

# Auth microservice
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d auth-ms

# Products microservice
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d products-ms

# Orders microservice
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d orders-ms

# Payments microservice
docker compose -f docker-compose.prod.yaml --env-file .env.production up --build -d payments-ms
```

> Docker solo rebuildeará la imagen del servicio indicado y reiniciará ese contenedor, dejando el resto intacto.

### ☁️ Cloud

Subir una imagen de producción, a la nube (Dockerhub, Azure Register Container, etc)

```sh
# Acceder al microservicio a subir
cd auth-ms

# Crear la imagen de producción
docker build -f Dockerfile.prod -t auth-ms .

# Etiqueta la imagen 'auth-ms' para el registro al que se va a subir (puede ser dockerhub)
docker tag auth-ms tiendamicroserviciosnest.azurecr.io/auth-ms

# También se puede crear la imagen directamente con el nombre a usar en el registro, para evitar renombrar la imagen
docker build -f Dockerfile.prod -t tiendamicroserviciosnest.azurecr.io/auth-ms .

# Iniciar sesión en Azure (tener instalado CLI de Azure y CLI de Docker)
az login

## Inicia sesión en el registro de contenedores de Azure con el nombre especificado.
az acr login --name tiendamicroserviciosnest

## Sube la imagen al registro de contenedores de Azure.
docker push tiendamicroserviciosnest.azurecr.io/auth-ms
```

## 3. 📚Links y documentación

- Client gateway:
  <http://localhost:3000/api/docs>

- Payments:
  <http://localhost:3003/api/docs>

- NATS monitor:
  <http://localhost:8222>
