# 🚀 Client Gateway (API Gateway)

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" />
</p>

<p align="center">
  El <b>API Gateway</b> principal para la aplicación, construido con <a href="http://nestjs.com/" target="blank">NestJS</a>. Se encarga de recibir las peticiones HTTP del cliente y enrutarlas a los microservicios correspondientes (Productos y Órdenes).
</p>

---

## 📋 Requisitos Previos

Asegúrate de tener instalados en tu sistema local:

- **Node.js** (v18 o superior)
- **pnpm** (Gestor de paquetes recomendado para este proyecto)

## 🛠️ Instalación

1. Clona el repositorio y navega al directorio del proyecto (si no estás ahí):
   ```bash
   cd client-gateway
   ```

2. Instala las dependencias usando `pnpm`:
   ```bash
   pnpm install
   ```

## ⚙️ Configuración de Variables de Entorno

Antes de ejecutar la aplicación, debes configurar las variables de entorno. 
Crea un archivo `.env` en la raíz del directorio `client-gateway` (si no existe), y usa la siguiente estructura:

```env
# Puerto donde correrá el API Gateway
PORT=3001

# Configuración del Microservicio de Productos
PRODUCTS_MICROSERVICES_HOST=localhost
PRODUCTS_MICROSERVICES_PORT=3000

# Configuración del Microservicio de Órdenes
ORDERS_MICROSERVICES_HOST=localhost
ORDERS_MICROSERVICES_PORT=3002
```

## ▶️ Ejecución del Proyecto

Puedes ejecutar el proyecto de distintas formas dependiendo de tus necesidades:

```bash
# Modo desarrollo
pnpm start

# Modo desarrollo (con hot-reload, RECOMENDADO)
pnpm start:dev

# Modo producción
pnpm start:prod
```

El Gateway estará corriendo por defecto en `http://localhost:3001` (o el puerto que hayas definido en tu `.env`).

## 🧪 Testing

Para correr las pruebas del proyecto:

```bash
# Pruebas unitarias
pnpm test

# Pruebas end-to-end
pnpm test:e2e

# Cobertura de código (Coverage)
pnpm test:cov
```

## 🏗️ Arquitectura

Este servicio actúa como un **API Gateway**. Su función principal es exponer endpoints HTTP RESTful al mundo exterior y comunicarse internamente vía TCP u otros transportes de microservicios con:
- `products-microservice`
- `orders-microservice`
