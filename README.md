# ShipNow API — Pre-entrega Módulo 1

- **Alumno:** Vergara Nicolas
- **Curso:** Programación Backend (III): Testing y Escalabilidad
- **Academia:** Coder House
- **Comisión:** #94930

---

## Descripción del Proyecto

**ShipNow** es una API RESTful construida desde cero con **Node.js**, **Express** y **MongoDB (Mongoose)** aplicando una **arquitectura profesional de 3 capas** (`Controller → Service → Repository`), validación estricta de variables de entorno al inicio (*fail-fast*) y centralización de constantes de dominio inmutables mediante `Object.freeze`.

---

## Estructura del Proyecto

```text
Backend-III/
├── .env.example                 # Plantilla de variables de entorno requeridas (sin secretos)
├── .gitignore                   # Exclusión de .env, node_modules y archivos temporales
├── package.json
├── README.md
├── src/
│   ├── app.js                   # Configuración de middlewares y montaje de rutas Express
│   ├── server.js                # Bootstrap del servidor HTTP y conexión a MongoDB
│   ├── config/
│   │   ├── env.config.js        # Único punto de lectura y validación de process.env
│   │   ├── database.js          # Conexión y desconexión de Mongoose
│   │   └── index.js             # Punto de exportación unificado de configuración
│   ├── constants/
│   │   └── index.js             # Diccionarios inmutables (Object.freeze): roles y estados
│   ├── models/
│   │   ├── product.model.js     # Esquema Mongoose de Productos
│   │   └── user.model.js        # Esquema Mongoose de Usuarios
│   ├── repositories/
│   │   ├── product.repository.js # Acceso a datos de Productos (filtros y proyecciones)
│   │   └── user.repository.js    # Acceso a datos de Usuarios (ocultamiento de password)
│   ├── services/
│   │   ├── product.service.js   # Reglas de negocio de Productos (stock, estados, permisos)
│   │   └── user.service.js      # Reglas de negocio de Usuarios (roles, unicidad, hashing)
│   ├── controllers/
│   │   ├── product.controller.js # Adaptador HTTP (req/res) para Productos
│   │   └── user.controller.js    # Adaptador HTTP (req/res) para Usuarios
│   ├── routes/
│   │   ├── index.js             # Enrutador raíz (/api)
│   │   ├── product.routes.js    # Mapeo mínimo ruta → ProductController
│   │   └── user.routes.js       # Mapeo mínimo ruta → UserController
│   ├── middlewares/
│   │   └── errorHandler.js      # Manejo centralizado de errores HTTP y rutas 404
│   └── utils/
│       ├── AppError.js          # Error tipado con código de estado HTTP
│       ├── constants.js         # Re-exportación de constantes del dominio
│       └── password.js          # Hashing seguro con node:crypto (scrypt)
└── tests/
    └── shipnow.test.js          # Tests de entorno, arquitectura y flujo HTTP en 3 capas
```

---

## Instrucciones para Correr el Proyecto Localmente

### 1. Requisitos previos
- **Node.js** `v20` o superior.
- Una instancia de **MongoDB** ejecutándose localmente o un cluster en **MongoDB Atlas**.

### 2. Clonar el repositorio e instalar dependencias

```bash
git clone https://github.com/vqn2410/Backend-III.git
cd Backend-III
npm install
```

### 3. Configurar las variables de entorno

Copia el archivo `.env.example` hacia `.env` y completa los valores correspondientes a tu entorno:

```bash
cp .env.example .env
```

Ejemplo de configuración en `.env`:

```dotenv
PORT=8080
MONGODB_URI=mongodb://127.0.0.1:27017/shipnow
NODE_ENV=development
```

> **Validación Fail-Fast:** Si falta cualquiera de las variables críticas (`PORT`, `MONGODB_URI` o `NODE_ENV`) o tiene un formato inválido, `src/config/env.config.js` lanza un `[ConfigError]` descriptivo y detiene el arranque antes de abrir puertos o intentar operaciones inconsistentes.

### 4. Iniciar el servidor

```bash
# Modo desarrollo (con recarga automática)
npm run dev

# Modo producción / estándar
npm start
```

### 5. Ejecutar las pruebas automatizadas

```bash
npm test
```

---

## ¿Por qué separar la lógica entre `Service` y `Repository`?

La separación entre **Service** y **Repository** evita acoplar las reglas del negocio de ShipNow con el motor de base de datos (**Mongoose/MongoDB**) y previene tanto los repositorios *"pasamanos"* como los modelos sobrecargados:

1. **Responsabilidad del `Repository` (Encapsulamiento de Persistencia):**
   - Es la **única capa** que conoce Mongoose, `ObjectId`, consultas y operadores de MongoDB.
   - **No es un simple pasamanos (`model.find()`):** aplica por defecto filtros de registros activos (`isActive: true` para *soft-delete*), valida identificadores `ObjectId` antes de consultar para no filtrar errores internos de Mongoose hacia capas superiores, ordena resultados y define **proyecciones seguras** (por ejemplo, `UserRepository` excluye siempre `-password -__v -isActive` para impedir fugas accidentales de hashes de contraseñas).
   - No toma decisiones comerciales ni valida permisos de negocio: únicamente recupera y persiste entidades limpias (`.lean()`).

2. **Responsabilidad del `Service` (Lógica de Negocio Pura):**
   - Desconoce si los datos provienen de MongoDB, PostgreSQL o un repositorio en memoria (lo que permite inyectar repositorios *in-memory* en los tests sin levantar una base real).
   - **Reglas de negocio en `ProductService`:** calcula y sincroniza automáticamente el estado del producto (`PRODUCT_STATUS.AVAILABLE` vs `PRODUCT_STATUS.OUT_OF_STOCK`) según el stock disponible, filtra productos agotados del catálogo público por defecto, verifica unicidad de `SKU` y restringe las bajas lógicas al rol `USER_ROLES.ADMIN`.
   - **Reglas de negocio en `UserService`:** valida que los roles asignados pertenezcan estrictamente al diccionario inmutable `USER_ROLES` (`ADMIN`, `USER`), verifica unicidad de correo electrónico, normaliza entradas y aplica hashing criptográfico (`scrypt`) a las contraseñas antes de delegar el guardado al repositorio.

3. **Responsabilidad del `Controller` y `Router` (Transporte HTTP):**
   - Las rutas (`src/routes/`) son mínimas y solo conectan cada verbo/path con el método del controlador.
   - Los controladores (`src/controllers/`) únicamente traducen `req` (params, query, body, headers) en llamadas al `Service` y devuelven el código de estado HTTP correspondiente (`HTTP_STATUS`).

---

## Endpoints Principales

### Healthcheck
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/health` | Verifica el estado operativo del servicio |

### Productos (`/api/products`)
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Lista productos con stock disponible (`?category=...&includeOutOfStock=true`) |
| `GET` | `/api/products/:id` | Obtiene el detalle de un producto por ID |
| `POST` | `/api/products` | Crea un producto validando SKU único y asignando estado según stock |
| `PUT` | `/api/products/:id` | Actualiza datos/stock y recalcula automáticamente su estado |
| `DELETE` | `/api/products/:id` | Baja lógica del producto (requiere rol `ADMIN` si se envía `x-user-role`) |

### Usuarios (`/api/users`)
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/users` | Lista usuarios activos sin exponer contraseñas (`?role=ADMIN\|USER`) |
| `GET` | `/api/users/:id` | Obtiene un usuario activo por ID |
| `POST` | `/api/users` | Registra un usuario validando email único, rol constante y hashing de clave |
| `PUT` | `/api/users/:id` | Actualiza perfil, rol o estado usando constantes inmutables |
| `DELETE` | `/api/users/:id` | Desactiva lógicamente una cuenta (requiere rol `ADMIN` si se envía `x-user-role`) |
