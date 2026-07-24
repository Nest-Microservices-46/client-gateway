# 🚀 Client Gateway (API Gateway)

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" />
</p>

<p align="center">
  El <b>API Gateway</b> principal para la aplicación, construido con <a href="http://nestjs.com/" target="blank">NestJS</a>. Se encarga de recibir las peticiones HTTP del cliente y enrutarlas a los microservicios correspondientes (Productos y Órdenes) a través de <a href="https://nats.io/" target="blank">NATS</a>.
</p>

---

## 📋 Requisitos Previos

Asegúrate de tener instalados en tu sistema local:

- **Node.js** (v18 o superior)
- **pnpm** (Gestor de paquetes recomendado para este proyecto)
- **Docker** (para levantar el servidor de NATS)

## 🛠️ Instalación

1. Clona el repositorio y navega al directorio del proyecto (si no estás ahí):
   ```bash
   cd client-gateway
   ```

2. Instala las dependencias usando `pnpm`:
   ```bash
   pnpm install
   ```

## 📡 NATS

Toda la comunicación entre el gateway y los microservicios pasa por un **servidor de NATS**. Es el primer proceso que hay que levantar: si NATS no está corriendo, ni el gateway ni los microservicios pueden hablar entre sí.

```bash
# Levantar el servidor de NATS
docker run -d --name nats-main -p 4222:4222 -p 6222:6222 -p 8222:8222 nats
```

Puertos que expone la imagen:

| Puerto | Uso |
|---|---|
| `4222` | Conexión de los clientes (es el que usan el gateway y los microservicios) |
| `6222` | Routing entre servidores NATS (clustering) |
| `8222` | Monitoreo HTTP → http://localhost:8222 |

Comandos útiles:

```bash
docker start nats-main     # volver a levantarlo si ya lo creaste antes
docker stop nats-main      # detenerlo
docker logs -f nats-main   # ver los logs
```

## ⚙️ Configuración de Variables de Entorno

Antes de ejecutar la aplicación, debes configurar las variables de entorno. 
Crea un archivo `.env` en la raíz del directorio `client-gateway` (si no existe), y usa la siguiente estructura:

```env
# Puerto donde correrá el API Gateway
PORT=3001

# Servidores de NATS (separados por coma, sin espacios)
NATS_SERVERS="nats://localhost:4222"

# Configuración del Microservicio de Productos
PRODUCTS_MICROSERVICES_HOST=localhost
PRODUCTS_MICROSERVICES_PORT=3000

# Configuración del Microservicio de Órdenes
ORDERS_MICROSERVICES_HOST=localhost
ORDERS_MICROSERVICES_PORT=3002
```

`NATS_SERVERS` se parsea como una lista separada por comas (`process.env.NATS_SERVERS.split(',')`), así que podés apuntar a varios servidores de un cluster: `"nats://localhost:4222,nats://localhost:4223"`.

> ⚠️ Las variables `PRODUCTS_MICROSERVICES_*` y `ORDERS_MICROSERVICES_*` quedaron de la etapa anterior (transporte TCP) y ya no se usan para conectarse, pero el esquema de validación de `src/config/envs.ts` las sigue exigiendo: si faltan, la app no arranca.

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

El Gateway estará corriendo por defecto en `http://localhost:3001` (o el puerto que hayas definido en tu `.env`), con el prefijo global `/api` (ej: `GET http://localhost:3001/api/products`).

### Orden de arranque

Con NATS de por medio ya no importa el orden entre microservicios (si uno no está arriba, el mensaje simplemente no se responde y el request falla por timeout), pero el broker sí tiene que estar primero:

```bash
# 1. NATS
docker run -d --name nats-main -p 4222:4222 -p 6222:6222 -p 8222:8222 nats

# 2. Base de datos de órdenes
cd ../orders-ms && docker compose up -d

# 3. Los tres servicios, cada uno en su terminal
cd products-ms    && pnpm start:dev
cd orders-ms      && pnpm start:dev
cd client-gateway && pnpm start:dev
```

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

Este servicio actúa como un **API Gateway**. Su función principal es exponer endpoints HTTP RESTful al mundo exterior y comunicarse internamente vía **NATS** con:
- `products-ms`
- `orders-ms`

```
                 HTTP                        NATS (:4222)
   Cliente  ──────────────►  client-gateway  ◄────────────►  ┌──────────────┐
                                :3001 /api                    │  products-ms │
                                                              │  orders-ms   │
                                                              └──────────────┘
                                                                    ▲   │
                                                                    └───┘
                                                          orders-ms también le
                                                          pide productos a
                                                          products-ms por NATS
```

Antes cada microservicio se registraba con su propio `ClientsModule` sobre `Transport.TCP` (host + puerto). Ahora hay un único cliente NATS compartido, definido en `src/nats/nats.module.ts`:

- `NatsModule` registra **y exporta** un solo `ClientProxy` bajo el token `NATS_SERVICE`.
- `ProductsModule` y `OrdersModule` simplemente importan `NatsModule`; los controladores inyectan `@Inject(NATS_SERVICE) private readonly client: ClientProxy`.
- Los *message patterns* no cambiaron: productos usa patrones objeto (`{ cmd: 'find_all_products' }`) y órdenes usa patrones string (`'createOrder'`). Con NATS, cada patrón se traduce en un *subject*, así que tienen que coincidir exactamente con el `@MessagePattern` del microservicio.

Para agregar un microservicio nuevo ya no hace falta tocar `ClientsModule`: alcanza con importar `NatsModule` en el módulo que lo necesite y usar el patrón correspondiente.
