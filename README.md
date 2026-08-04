# 🚀 Client Gateway (API Gateway)

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" />
</p>

<p align="center">
  El <b>API Gateway</b> principal para la aplicación, construido con <a href="http://nestjs.com/" target="blank">NestJS</a>. Es el único servicio con HTTP público: recibe las peticiones del cliente y las enruta a los microservicios (Productos, Órdenes, Pagos y Auth) a través de <a href="https://nats.io/" target="blank">NATS</a>.
</p>

---

No tiene lógica de negocio ni base de datos. Un controller acá es un `ClientProxy` inyectado y un `send()`.

## 📖 Documentación de la API (Swagger)

Con el gateway corriendo:

**http://localhost:3001/api/docs**

Cada endpoint trae el body de ejemplo cargado, los valores válidos de cada enum y una descripción de a qué microservicio se reenvía. El spec crudo, para importar a Postman o Insomnia, está en `/api/docs-json`.

Para probar el endpoint protegido: `POST /api/auth/login` → copiar el `token` → botón **Authorize** → `GET /api/auth/verify`.

## 🔀 Endpoints

| Método | Ruta | Reenvía a |
|---|---|---|
| `POST` | `/api/auth/register` | `auth-ms` · `auth.register.user` |
| `POST` | `/api/auth/login` | `auth-ms` · `auth.login.user` |
| `GET` | `/api/auth/verify` 🔒 | `auth-ms` · `auth.verify.user` |
| `GET` | `/api/products` | `products-ms` · `{ cmd: 'find_all_products' }` |
| `GET` | `/api/products/:id` | `products-ms` · `{ cmd: 'find_one_product' }` |
| `POST` | `/api/products` | `products-ms` · `{ cmd: 'create_product' }` |
| `PATCH` | `/api/products/:id` | `products-ms` · `{ cmd: 'update_product' }` |
| `DELETE` | `/api/products/:id` | `products-ms` · `{ cmd: 'remove_product' }` |
| `POST` | `/api/orders` | `orders-ms` · `createOrder` |
| `GET` | `/api/orders` | `orders-ms` · `findAllOrders` |
| `GET` | `/api/orders/:id` | `orders-ms` · `findOneOrder` |
| `PATCH` | `/api/orders/:id` | `orders-ms` · `changeOrderStatus` |

> **No hay rutas de payments.** La sesión de pago viene dentro de la respuesta de `POST /api/orders`, que devuelve `{ order, paymentSession }`.

## 📋 Requisitos Previos

- **Node.js 22**
- **pnpm** (este servicio usa pnpm, no npm)
- **Docker** (para NATS, o para levantar todo el stack)

## 🛠️ Instalación

```bash
cd client-gateway
pnpm install
```

> El build de Docker corre `pnpm install --frozen-lockfile`, así que un `pnpm-lock.yaml` desactualizado rompe la imagen. Después de tocar dependencias: `pnpm install --lockfile-only`.

## 📡 NATS

Toda la comunicación entre el gateway y los microservicios pasa por un **servidor de NATS**. Es el primer proceso que hay que levantar: si NATS no está corriendo, nadie puede hablar con nadie.

```bash
docker run -d --name nats-main -p 4222:4222 -p 6222:6222 -p 8222:8222 nats
```

| Puerto | Uso |
|---|---|
| `4222` | Conexión de los clientes |
| `6222` | Routing entre servidores NATS (clustering) |
| `8222` | Monitoreo HTTP → http://localhost:8222 |

> ⚠️ No levantes este contenedor si vas a usar `docker compose up` desde la raíz del proyecto: pelean por los mismos puertos del host.

## ⚙️ Variables de Entorno

```bash
cp .env.template .env
```

```env
PORT=3001
NATS_SERVERS="nats://localhost:4222"

PRODUCTS_MICROSERVICES_HOST=localhost
PRODUCTS_MICROSERVICES_PORT=3000
ORDERS_MICROSERVICES_HOST=localhost
ORDERS_MICROSERVICES_PORT=3002
```

`NATS_SERVERS` se parsea como lista separada por comas, así que podés apuntar a varios servidores de un cluster: `"nats://localhost:4222,nats://localhost:4223"`.

> ⚠️ Las variables `PRODUCTS_MICROSERVICES_*` y `ORDERS_MICROSERVICES_*` quedaron de la etapa TCP y ya no se usan para conectarse, pero el esquema de Joi de `src/config/envs.ts` las sigue exigiendo: si faltan, la app no arranca.

> Este `.env` sirve solo para correr el gateway **a mano**. Bajo Docker la configuración llega desde el bloque `environment:` del compose — el `.env` está en el `.dockerignore` y nunca entra a la imagen.

## ▶️ Ejecución

Lo normal es levantar todo el stack desde la raíz del proyecto:

```bash
docker compose up -d --build
```

Solo, con NATS ya corriendo:

```bash
pnpm start:dev      # hot-reload, recomendado
pnpm start:prod     # node dist/main
```

El gateway queda en `http://localhost:3001`, con prefijo global `/api`.

## 🧪 Testing

```bash
pnpm test
pnpm test:e2e
pnpm test:cov
```

## 🏗️ Arquitectura

```
                 HTTP                        NATS (:4222)
   Cliente  ──────────────►  client-gateway  ◄────────────►  ┌──────────────┐
                                :3001 /api                   │  products-ms │
                                                             │  orders-ms   │
                                                             │  payments-ms │
                                                             │  auth-ms     │
                                                             └──────────────┘
                                                                   ▲   │
                                                                   └───┘
                                                    orders-ms también le pide
                                                    productos a products-ms y
                                                    sesiones de pago a payments-ms
```

### Un solo cliente NATS

Antes cada microservicio se registraba con su propio `ClientsModule` sobre `Transport.TCP`. Ahora hay un único cliente compartido, en `src/nats/nats.module.ts`:

- `NatsModule` registra **y exporta** un solo `ClientProxy` bajo el token `NATS_SERVICE`.
- Los módulos de features simplemente importan `NatsModule`; los controllers inyectan `@Inject(NATS_SERVICE) private readonly client: ClientProxy`.
- Con NATS cada patrón se traduce en un *subject*, así que tiene que coincidir **exactamente** con el `@MessagePattern` del microservicio. Un typo no es un error de compilación: es un `EmptyResponseException` en runtime.

Los estilos de patrón difieren por servicio y hay que copiarlos tal cual: `products-ms` usa objetos (`{ cmd: 'find_all_products' }`), `orders-ms` usa strings (`'createOrder'`), y `payments-ms`/`auth-ms` usan strings con puntos (`'auth.login.user'`).

Para agregar un microservicio nuevo alcanza con importar `NatsModule` donde haga falta.

> El `ClientsModule.register([...])` está escrito dos veces en ese archivo, una en `imports` y otra en `exports`. Un cambio de transporte hay que hacerlo en las dos copias.

### 🔐 Autenticación

`AuthGuard` (`src/auth/guard/auth.guard.ts`) saca el token `Bearer` del request y lo manda por NATS a `auth-ms`. **El gateway no conoce `JWT_SECRET` ni tiene `@nestjs/jwt`**: no firma ni verifica nada, delega.

Cuando `auth-ms` responde, el guard deja `request.user` y `request.token` — y ese token es uno **nuevo**, recién firmado, así que una sesión activa se renueva sola en lugar de vencer a mitad de uso.

Los decoradores `@User()` y `@Token()` (`src/auth/decorators/`) solo leen lo que el guard escribió. Si el guard no corrió tiran `InternalServerErrorException`: es un error de wiring, no un usuario anónimo.

### ❗ Manejo de errores

Los microservicios tiran `RpcException` con un objeto adentro. El filtro global `src/common/exceptions/rpc-exception.filter.ts` lo desarma: si el payload trae `status` y `message`, se responde con ese status HTTP; cualquier otra cosa cae en **400**.

Por eso `products-ms`, que emite `statusCode` en vez de `status`, devuelve 400 donde correspondería 404. En código nuevo va `status`.

## ⚠️ Cosas a tener en cuenta

**Los DTOs están duplicados a propósito.** `src/common/dto`, `src/orders/dto` y `src/auth/dto` espejan los de los microservicios. Los dos lados corren `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`, así que un campo declarado de un solo lado **se rechaza**, no se ignora. Un cambio de payload se aplica en ambos.

Lo mismo con el enum `OrderStatus` (`src/orders/enum/order.enum.ts`): escrito a mano acá, generado por Prisma en `orders-ms`.

**Un tipo usado en una firma decorada necesita `import type`** (`TS1272`), porque el proyecto compila con `isolatedModules` + `emitDecoratorMetadata`.

**Es el único servicio en Node 21** (`node:21-alpine3.19`). Funciona solo porque no tiene Prisma, que exige Node 20.19+, 22.12+ o 24+.
