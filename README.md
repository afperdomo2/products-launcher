# 🚀 Products Launcher

## 1. Configurar el proyecto

### 1.1 Variables de entorno

Crear el archivo `.env` con base en `.env.example`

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

**Construir las imágenes**

```sh
docker compose -f docker-compose.prod.yaml build
```

**Ejecutar los contenedores**

```sh
docker compose -f docker-compose.prod.yaml up
```

**Detener los contenedores**

```sh
docker compose -f docker-compose.prod.yaml down
```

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
