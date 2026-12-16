import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';

import { createApp } from '../src/app.js';
import {
  HTTP_STATUS,
  NODE_ENVIRONMENTS,
  PRODUCT_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../src/constants/index.js';
import { ProductController } from '../src/controllers/product.controller.js';
import { UserController } from '../src/controllers/user.controller.js';
import { ProductService } from '../src/services/product.service.js';
import { UserService } from '../src/services/user.service.js';

class InMemoryProductRepository {
  constructor() {
    this.items = new Map();
    this.seq = 1;
  }

  async getAll({ category, status } = {}) {
    return [...this.items.values()]
      .filter((item) => item.isActive)
      .filter((item) => (!category ? true : item.category === category))
      .filter((item) => (!status ? true : item.status === status))
      .map(({ isActive, ...publicFields }) => ({ ...publicFields }));
  }

  async getById(id) {
    const item = this.items.get(id);
    if (!item || !item.isActive) return null;
    const { isActive, ...publicFields } = item;
    return { ...publicFields };
  }

  async getBySku(sku) {
    const found = [...this.items.values()].find((item) => item.sku === sku);
    if (!found) return null;
    const { isActive, ...publicFields } = found;
    return { ...publicFields };
  }

  async create(data) {
    const id = String(this.seq++);
    const record = { _id: id, ...data, isActive: true };
    this.items.set(id, record);
    const { isActive, ...publicFields } = record;
    return { ...publicFields };
  }

  async updateById(id, updates) {
    const current = this.items.get(id);
    if (!current || !current.isActive) return null;
    const updated = { ...current, ...updates };
    this.items.set(id, updated);
    const { isActive, ...publicFields } = updated;
    return { ...publicFields };
  }

  async softDeleteById(id) {
    const current = this.items.get(id);
    if (!current || !current.isActive) return null;
    const updated = {
      ...current,
      isActive: false,
      status: PRODUCT_STATUS.DISCONTINUED,
    };
    this.items.set(id, updated);
    const { isActive, ...publicFields } = updated;
    return { ...publicFields };
  }
}

class InMemoryUserRepository {
  constructor() {
    this.items = new Map();
    this.seq = 1;
  }

  sanitize(record) {
    const { password, isActive, ...safe } = record;
    return { ...safe };
  }

  async getAll({ role, status } = {}) {
    return [...this.items.values()]
      .filter((item) => item.isActive)
      .filter((item) => (!role ? true : item.role === role))
      .filter((item) => (!status ? true : item.status === status))
      .map((item) => this.sanitize(item));
  }

  async getById(id) {
    const item = this.items.get(id);
    if (!item || !item.isActive) return null;
    return this.sanitize(item);
  }

  async getByEmail(email) {
    const found = [...this.items.values()].find((item) => item.email === email);
    if (!found) return null;
    return this.sanitize(found);
  }

  async create(data) {
    const id = String(this.seq++);
    const record = { _id: id, ...data, isActive: true };
    this.items.set(id, record);
    return this.sanitize(record);
  }

  async updateById(id, updates) {
    const current = this.items.get(id);
    if (!current || !current.isActive) return null;
    const updated = { ...current, ...updates };
    this.items.set(id, updated);
    return this.sanitize(updated);
  }

  async softDeleteById(id) {
    const current = this.items.get(id);
    if (!current || !current.isActive) return null;
    const updated = { ...current, isActive: false, status: USER_STATUS.INACTIVE };
    this.items.set(id, updated);
    return this.sanitize(updated);
  }
}

describe('ShipNow — Pre-entrega Módulo 1', () => {
  describe('1. Configuración de entorno y validación al arranque', () => {
    let isolatedCwd;

    before(() => {
      isolatedCwd = mkdtempSync(join(tmpdir(), 'shipnow-env-test-'));
    });

    after(() => {
      rmSync(isolatedCwd, { recursive: true, force: true });
    });

    it('aborta el arranque con error descriptivo si falta MONGODB_URI', () => {
      const serverEntry = join(process.cwd(), 'src/server.js');
      const result = spawnSync(
        process.execPath,
        [serverEntry],
        {
          cwd: isolatedCwd,
          env: { PATH: '', PORT: '8080', NODE_ENV: 'development' },
          encoding: 'utf8',
          timeout: 5000,
        }
      );

      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /\[ConfigError\]/);
      assert.match(result.stderr, /MONGODB_URI/);
    });

    it('valida correctamente PORT, MONGODB_URI y NODE_ENV cuando están presentes', () => {
      const configUrl = pathToFileURL(join(process.cwd(), 'src/config/index.js')).href;
      const result = spawnSync(
        process.execPath,
        [
          '-e',
          `import(${JSON.stringify(configUrl)}).then(({ envConfig }) => console.log(JSON.stringify(envConfig)))`,
        ],
        {
          cwd: isolatedCwd,
          env: {
            PATH: '',
            PORT: '8080',
            MONGODB_URI: 'mongodb://127.0.0.1:27017/shipnow_test',
            NODE_ENV: 'test',
          },
          encoding: 'utf8',
          timeout: 5000,
        }
      );

      assert.equal(result.status, 0);
      const parsed = JSON.parse(result.stdout.trim());
      assert.deepEqual(parsed, {
        port: 8080,
        mongodbUri: 'mongodb://127.0.0.1:27017/shipnow_test',
        nodeEnv: 'test',
      });
    });
  });

  describe('2. Constantes de dominio inmutables y aislamiento de capas', () => {
    it('congela todos los diccionarios de constantes con Object.freeze', () => {
      for (const dictionary of [
        USER_ROLES,
        USER_STATUS,
        PRODUCT_STATUS,
        NODE_ENVIRONMENTS,
        HTTP_STATUS,
      ]) {
        assert.equal(Object.isFrozen(dictionary), true);
      }

      assert.throws(() => {
        USER_ROLES.SUPERADMIN = 'SUPERADMIN';
      }, TypeError);
    });

    it('garantiza que Controllers, Services y Routes no importan Mongoose ni Models, y process.env solo existe en env.config.js', () => {
      const restrictedDirs = ['src/controllers', 'src/services', 'src/routes'];
      for (const dir of restrictedDirs) {
        for (const file of readdirSync(dir)) {
          const source = readFileSync(join(dir, file), 'utf8');
          assert.doesNotMatch(source, /from\s+['"]mongoose['"]/);
          assert.doesNotMatch(source, /models\//);
        }
      }

      const allSrcDirs = [
        'src',
        'src/config',
        'src/constants',
        'src/controllers',
        'src/middlewares',
        'src/models',
        'src/repositories',
        'src/routes',
        'src/services',
        'src/utils',
      ];

      for (const dir of allSrcDirs) {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
          const fullPath = join(dir, entry.name);
          if (fullPath === join('src/config', 'env.config.js')) continue;
          const source = readFileSync(fullPath, 'utf8');
          assert.doesNotMatch(
            source,
            /process\.env/,
            `No se permite process.env fuera de env.config.js (encontrado en ${fullPath})`
          );
        }
      }
    });
  });

  describe('3. Flujo HTTP en 3 capas (Router → Controller → Service → Repository)', () => {
    let server;
    let baseUrl;
    let userRepo;

    before(async () => {
      const productRepo = new InMemoryProductRepository();
      userRepo = new InMemoryUserRepository();

      const app = createApp({
        productController: new ProductController(new ProductService(productRepo)),
        userController: new UserController(new UserService(userRepo)),
      });

      await new Promise((resolve) => {
        server = app.listen(0, () => {
          const { port } = server.address();
          baseUrl = `http://127.0.0.1:${port}`;
          resolve();
        });
      });
    });

    after(async () => {
      await new Promise((resolve) => server.close(resolve));
    });

    it('Products: gestiona alta, cálculo automático de estado por stock, filtrado de agotados y control de rol ADMIN', async () => {
      const createAvailableRes = await fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Caja Express M',
          sku: 'box-m-01',
          category: 'embalaje',
          price: 1500,
          stock: 10,
        }),
      });
      assert.equal(createAvailableRes.status, HTTP_STATUS.CREATED);
      const createdAvailable = await createAvailableRes.json();
      assert.equal(createdAvailable.data.sku, 'BOX-M-01');
      assert.equal(createdAvailable.data.status, PRODUCT_STATUS.AVAILABLE);

      const createEmptyRes = await fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Cinta Fragil',
          sku: 'tape-01',
          category: 'embalaje',
          price: 800,
          stock: 0,
        }),
      });
      assert.equal(createEmptyRes.status, HTTP_STATUS.CREATED);
      const createdEmpty = await createEmptyRes.json();
      assert.equal(createdEmpty.data.status, PRODUCT_STATUS.OUT_OF_STOCK);

      // Por defecto Service filtra productos sin stock
      const publicCatalogRes = await fetch(`${baseUrl}/api/products`);
      const publicCatalog = await publicCatalogRes.json();
      assert.equal(publicCatalog.count, 1);
      assert.equal(publicCatalog.data[0].sku, 'BOX-M-01');

      // Con includeOutOfStock=true retorna todos los activos
      const fullCatalogRes = await fetch(`${baseUrl}/api/products?includeOutOfStock=true`);
      const fullCatalog = await fullCatalogRes.json();
      assert.equal(fullCatalog.count, 2);

      // Actualizar stock a 0 cambia automáticamente el estado a OUT_OF_STOCK
      const updateRes = await fetch(`${baseUrl}/api/products/${createdAvailable.data._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: 0 }),
      });
      const updated = await updateRes.json();
      assert.equal(updated.data.status, PRODUCT_STATUS.OUT_OF_STOCK);

      // Rol USER no puede eliminar productos
      const forbiddenDelete = await fetch(
        `${baseUrl}/api/products/${createdAvailable.data._id}`,
        {
          method: 'DELETE',
          headers: { 'x-user-role': USER_ROLES.USER },
        }
      );
      assert.equal(forbiddenDelete.status, HTTP_STATUS.FORBIDDEN);

      // Rol ADMIN da de baja el producto
      const adminDelete = await fetch(
        `${baseUrl}/api/products/${createdAvailable.data._id}`,
        {
          method: 'DELETE',
          headers: { 'x-user-role': USER_ROLES.ADMIN },
        }
      );
      assert.equal(adminDelete.status, HTTP_STATUS.OK);
    });

    it('Users: registra usuarios con rol validado por constantes, hashea password y nunca la expone', async () => {
      const createUserRes = await fetch(`${baseUrl}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Nicolas',
          lastName: 'Vergara',
          email: 'Nico@ShipNow.com',
          password: 'PasswordSegura123',
          role: USER_ROLES.ADMIN,
        }),
      });
      assert.equal(createUserRes.status, HTTP_STATUS.CREATED);
      const createdUser = await createUserRes.json();
      assert.equal(createdUser.data.email, 'nico@shipnow.com');
      assert.equal(createdUser.data.role, USER_ROLES.ADMIN);
      assert.equal(createdUser.data.status, USER_STATUS.ACTIVE);
      assert.equal('password' in createdUser.data, false);

      // Verifica que en persistencia la contraseña se guardó hasheada, no en texto plano
      const rawStored = userRepo.items.get(createdUser.data._id);
      assert.notEqual(rawStored.password, 'PasswordSegura123');
      assert.match(rawStored.password, /^[0-9a-f]{32}:[0-9a-f]{128}$/);

      // Rechaza email duplicado (409)
      const duplicateRes = await fetch(`${baseUrl}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Otro',
          lastName: 'Usuario',
          email: 'nico@shipnow.com',
          password: 'PasswordSegura123',
        }),
      });
      assert.equal(duplicateRes.status, HTTP_STATUS.CONFLICT);

      // Rechaza roles inexistentes en USER_ROLES (400)
      const invalidRoleRes = await fetch(`${baseUrl}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Test',
          lastName: 'Guest',
          email: 'guest@shipnow.com',
          password: 'PasswordSegura123',
          role: 'GUEST',
        }),
      });
      assert.equal(invalidRoleRes.status, HTTP_STATUS.BAD_REQUEST);
    });
  });
});
