# ShipNow API — Pre-entrega Módulo 2 (Mocking y Carga de Datos)

- **Alumno:** Vergara Nicolas
- **Curso:** Programación Backend (III): Testing y Escalabilidad
- **Academia:** Coder House
- **Comisión:** #94930

---

## Descripción del Proyecto

**ShipNow** es una API RESTful desarrollada en **Node.js**, **Express** y **MongoDB (Mongoose)** organizada en una **arquitectura profesional de 3 capas** (`Controller → Service → Repository`), con configuración de entorno validada al arranque (*fail-fast*), constantes de dominio congeladas (`Object.freeze`) y un **sistema integral de Mocking y Seeding controlado** bajo `/api/mocks`.

> **Ramas del repositorio:**
> - `pre-entrega-1`: Estado congelado de la Pre-entrega del Módulo 1.
> - `main`: Pre-entrega del Módulo 2 (Mocking y carga controlada de datos de prueba para Usuarios, Repartidores, Pedidos y Entregas).

---

## Estructura del Proyecto

```text
Backend-III/
├── .env.example                    # Plantilla de variables de entorno requeridas (sin secretos)
├── .gitignore                      # Exclusión de .env, node_modules y archivos temporales
├── package.json
├── README.md
├── src/
│   ├── app.js                      # Configuración de middlewares y montaje de rutas Express
│   ├── server.js                   # Bootstrap del servidor HTTP y conexión a MongoDB
│   ├── config/
│   │   ├── env.config.js           # Único punto de lectura y validación de process.env
│   │   ├── database.js             # Conexión y desconexión de Mongoose
│   │   └── index.js                # Exportación unificada de configuración
│   ├── constants/
│   │   └── index.js                # Constantes congeladas (roles, estados, prioridades, límites)
│   ├── models/
│   │   ├── product.model.js        # Esquema Mongoose de Productos
│   │   ├── user.model.js           # Esquema Mongoose de Usuarios y Repartidores
│   │   ├── order.model.js          # Esquema Mongoose de Pedidos (customer -> User)
│   │   └── delivery.model.js       # Esquema Mongoose de Entregas (order -> Order, courier -> User)
│   ├── repositories/
│   │   ├── product.repository.js   # Persistencia y proyecciones de Productos
│   │   ├── user.repository.js      # Persistencia, insertMany y ocultamiento de password
│   │   ├── order.repository.js     # Persistencia, populate de cliente y lote de Pedidos
│   │   └── delivery.repository.js  # Persistencia, populate de pedido/repartidor y lote de Entregas
│   ├── services/
│   │   ├── product.service.js      # Reglas de negocio de Productos
│   │   ├── user.service.js         # Reglas de negocio de Usuarios
│   │   ├── order.service.js        # Reglas de negocio de Pedidos (cálculo de total y estados)
│   │   ├── delivery.service.js     # Reglas de negocio de Entregas (coherencia estado/repartidor)
│   │   └── mock.service.js         # Orquestación de mocks en memoria y seeding controlado en DB
│   ├── controllers/
│   │   ├── product.controller.js
│   │   ├── user.controller.js
│   │   ├── order.controller.js
│   │   ├── delivery.controller.js
│   │   └── mock.controller.js      # Controlador HTTP de /api/mocks
│   ├── routes/
│   │   ├── index.js                # Enrutador raíz (/api)
│   │   ├── product.routes.js
│   │   ├── user.routes.js
│   │   ├── order.routes.js
│   │   ├── delivery.routes.js
│   │   └── mock.routes.js          # Router mínimo bajo /api/mocks
│   ├── middlewares/
│   │   └── errorHandler.js         # Manejo centralizado de errores HTTP y rutas 404
│   └── utils/
│       ├── AppError.js             # Error de dominio tipado con status HTTP
│       ├── constants.js            # Re-exportación de constantes
│       ├── mockGenerator.js        # Constructores de entidades simuladas con @faker-js/faker
│       └── password.js             # Hashing seguro con node:crypto (scrypt)
└── tests/
    ├── shipnow.test.js             # Tests de entorno, aislamiento de capas, Products y Users
    └── mocks.test.js               # Tests de mocking sin persistencia y seeding relacional
```

---

## Instrucciones para Correr el Proyecto Localmente

### 1. Requisitos previos
- **Node.js** `v20` o superior.
- **MongoDB** ejecutándose localmente o en **MongoDB Atlas**.

### 2. Instalar dependencias y configurar variables de entorno

```bash
npm install
cp .env.example .env
```

Completa `.env` con tus valores locales:

```dotenv
PORT=8080
MONGODB_URI=mongodb://127.0.0.1:27017/shipnow
NODE_ENV=development
```

### 3. Iniciar el servidor y correr tests

```bash
# Modo desarrollo
npm run dev

# Modo estándar
npm start

# Ejecutar toda la suite de tests automatizados
npm test
```

---

## Módulo de Mocking y Carga de Datos (`/api/mocks`)

El módulo de mocking utiliza `@faker-js/faker` (locale español) respetando estrictamente la separación por capas (`mock.routes.js → MockController → MockService → Repositories`) y las constantes congeladas en `src/constants/index.js`:

- **Roles de usuario (`USER_ROLES`):** `ADMIN`, `USER`, `DELIVERY` (repartidor).
- **Estados de pedido (`ORDER_STATUS`):** `PENDING`, `CONFIRMED`, `IN_TRANSIT`, `DELIVERED`, `CANCELLED`.
- **Prioridades de pedido (`ORDER_PRIORITY`):** `LOW`, `NORMAL`, `HIGH`, `EXPRESS`.
- **Estados de entrega (`DELIVERY_STATUS`):** `PENDING_ASSIGNMENT`, `ASSIGNED`, `IN_TRANSIT`, `DELIVERED`, `FAILED`.
- **Control de volumen (`MOCK_LIMITS`):** Todas las cantidades se validan entre `1` y `100` registros por petición (`400 Bad Request` fuera de rango).

### Relaciones y Coherencia de Datos Generados

1. **Pedido ↔ Usuario (`order.customer`):** Cada pedido referencia el `_id` de un usuario cliente con rol `USER_ROLES.USER` y calcula `totalAmount` a partir de sus ítems.
2. **Entrega ↔ Pedido (`delivery.order`):** Cada entrega referencia el `_id` de un pedido, sincroniza su dirección de destino (`destinationAddress === order.shippingAddress`) y deriva un estado coherente con el pedido.
3. **Entrega ↔ Repartidor (`delivery.courier`):**
   - Si la entrega está en `PENDING_ASSIGNMENT`, `courier` queda en `null`.
   - Si la entrega está `ASSIGNED`, `IN_TRANSIT`, `DELIVERED` o `FAILED`, `courier` referencia el `_id` de un usuario con rol coherente `USER_ROLES.DELIVERY`.

---

### 1. Endpoints de Simulación (NO guardan datos en MongoDB)

| Método | Ruta | Parámetros Query | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/mocks` | `?users=4&couriers=2&orders=6` | Devuelve en memoria el grafo completo `{ users, couriers, orders, deliveries }` sin guardar en DB. |
| `GET` | `/api/mocks/dataset` | `?users=4&couriers=2&orders=6` | Alias explícito del dataset relacional completo en memoria. |
| `GET` | `/api/mocks/users` | `?qty=5` *(default: 10)* | Genera usuarios simulados con roles válidos (`USER`, `DELIVERY`, `ADMIN`) sin exponer `password`. |
| `GET` | `/api/mocks/couriers` | `?qty=5` *(default: 10)* | Genera repartidores simulados exclusivamente con rol `DELIVERY`. |
| `GET` | `/api/mocks/orders` | `?qty=5` *(default: 10)* | Genera pedidos simulados con estados/prioridades válidos asociados a clientes simulados. |
| `GET` | `/api/mocks/deliveries` | `?qty=5` *(default: 10)* | Genera entregas simuladas asociadas a pedidos y, cuando corresponde, a repartidores. |

#### Ejemplos de prueba con `curl` (sin persistencia)

```bash
# Generar 2 usuarios simulados en memoria
curl "http://localhost:8080/api/mocks/users?qty=2"

# Generar 3 repartidores simulados (rol DELIVERY)
curl "http://localhost:8080/api/mocks/couriers?qty=3"

# Generar un dataset relacional completo sin tocar MongoDB
curl "http://localhost:8080/api/mocks/dataset?users=3&couriers=2&orders=4"
```

---

### 2. Endpoint de Carga Controlada en MongoDB (`POST /api/mocks/seed`)

Inserta registros reales de prueba en MongoDB en orden referencial (`Users/Couriers → Orders → Deliveries`) a través de `UserRepository`, `OrderRepository` y `DeliveryRepository`, almacenando contraseñas hasheadas con `scrypt`.

- **Por query param rápido:** `POST /api/mocks/seed?qty=10` (inserta `10` clientes, `5` repartidores, `10` pedidos vinculados a esos clientes y `10` entregas vinculadas a esos pedidos y repartidores).
- **Por body JSON personalizado:** permite controlar cantidades individuales (`1..100`) para `users`, `couriers` y `orders`.

#### Ejemplos de carga de datos de prueba

```bash
# Opción A: Carga rápida por query (?qty=6)
curl -X POST "http://localhost:8080/api/mocks/seed?qty=6"

# Opción B: Carga personalizada por JSON body (relacional completa)
curl -X POST "http://localhost:8080/api/mocks/seed" \
  -H "Content-Type: application/json" \
  -d '{ "users": 5, "couriers": 3, "orders": 8 }'

# Opción C: Carga granular de una colección puntual (ej. solo 10 usuarios)
curl -X POST "http://localhost:8080/api/mocks/seed" \
  -H "Content-Type: application/json" \
  -d '{ "users": 10 }'
```

#### Verificación de los registros insertados en MongoDB

Una vez ejecutado `POST /api/mocks/seed`, puedes consultar las colecciones reales pobladas (`populate`) desde los endpoints de dominio:

```bash
curl "http://localhost:8080/api/users"
curl "http://localhost:8080/api/users?role=DELIVERY"
curl "http://localhost:8080/api/orders"
curl "http://localhost:8080/api/deliveries"
```

---

## Separación de Responsabilidades (`Service` vs `Repository`)

- **`Repositories` (`src/repositories/`):** Único punto de contacto con Mongoose. Encapsulan validación de `ObjectId`, filtros por defecto (`isActive: true`), `.populate()` de relaciones (`customer`, `order`, `courier`), inserciones por lote (`insertMany`) y proyecciones seguras (`-password -__v -isActive`).
- **`Services` (`src/services/`):** Contienen la lógica de negocio pura sin importar Mongoose (cálculo de estados por stock, cálculo de `totalAmount`, validación de roles/estados/prioridades mediante constantes congeladas, límites `1..100` en `MockService` y orquestación transaccional de relaciones en `seedDatabase`).
- **`Controllers` y `Routes` (`src/controllers/`, `src/routes/`):** Rutas mínimas que conectan el path HTTP con el método del controlador, sin lógica de negocio ni acceso a base de datos.
