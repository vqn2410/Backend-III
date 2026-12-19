import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createApp } from '../src/app.js';
import {
  DELIVERY_STATUS,
  HTTP_STATUS,
  MOCK_LIMITS,
  ORDER_PRIORITY,
  ORDER_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../src/constants/index.js';
import { DeliveryController } from '../src/controllers/delivery.controller.js';
import { MockController } from '../src/controllers/mock.controller.js';
import { OrderController } from '../src/controllers/order.controller.js';
import { UserController } from '../src/controllers/user.controller.js';
import { DeliveryModel } from '../src/models/delivery.model.js';
import { OrderModel } from '../src/models/order.model.js';
import { UserModel } from '../src/models/user.model.js';
import { DeliveryService } from '../src/services/delivery.service.js';
import { MockService } from '../src/services/mock.service.js';
import { OrderService } from '../src/services/order.service.js';
import { UserService } from '../src/services/user.service.js';
import {
  generateMockCourier,
  generateMockDelivery,
  generateMockOrder,
  generateMockUser,
} from '../src/utils/mockGenerator.js';

class InMemoryUserRepository {
  constructor() {
    this.items = new Map();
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
    return found ? this.sanitize(found) : null;
  }

  async create(data) {
    const record = { ...data, isActive: true };
    this.items.set(record._id, record);
    return this.sanitize(record);
  }

  async createMany(usersData) {
    return Promise.all(usersData.map((data) => this.create(data)));
  }
}

class InMemoryOrderRepository {
  constructor() {
    this.items = new Map();
  }

  sanitize(record) {
    const { isActive, ...safe } = record;
    return { ...safe };
  }

  async getAll({ status, priority, customer } = {}) {
    return [...this.items.values()]
      .filter((item) => item.isActive)
      .filter((item) => (!status ? true : item.status === status))
      .filter((item) => (!priority ? true : item.priority === priority))
      .filter((item) => (!customer ? true : item.customer === customer))
      .map((item) => this.sanitize(item));
  }

  async getById(id) {
    const item = this.items.get(id);
    if (!item || !item.isActive) return null;
    return this.sanitize(item);
  }

  async create(data) {
    const record = { ...data, isActive: true };
    this.items.set(record._id, record);
    return this.sanitize(record);
  }

  async createMany(ordersData) {
    return Promise.all(ordersData.map((data) => this.create(data)));
  }
}

class InMemoryDeliveryRepository {
  constructor() {
    this.items = new Map();
  }

  sanitize(record) {
    const { isActive, ...safe } = record;
    return { ...safe };
  }

  async getAll({ status, courier } = {}) {
    return [...this.items.values()]
      .filter((item) => item.isActive)
      .filter((item) => (!status ? true : item.status === status))
      .filter((item) => (!courier ? true : item.courier === courier))
      .map((item) => this.sanitize(item));
  }

  async getById(id) {
    const item = this.items.get(id);
    if (!item || !item.isActive) return null;
    return this.sanitize(item);
  }

  async create(data) {
    const record = { ...data, isActive: true };
    this.items.set(record._id, record);
    return this.sanitize(record);
  }

  async createMany(deliveriesData) {
    return Promise.all(deliveriesData.map((data) => this.create(data)));
  }
}

describe('ShipNow — Pre-entrega Módulo 2 (Mocking y Carga de Datos)', () => {
  let server;
  let baseUrl;
  let userRepo;
  let orderRepo;
  let deliveryRepo;

  before(async () => {
    userRepo = new InMemoryUserRepository();
    orderRepo = new InMemoryOrderRepository();
    deliveryRepo = new InMemoryDeliveryRepository();

    const app = createApp({
      userController: new UserController(new UserService(userRepo)),
      orderController: new OrderController(new OrderService(orderRepo, userRepo)),
      deliveryController: new DeliveryController(
        new DeliveryService(deliveryRepo, orderRepo, userRepo)
      ),
      mockController: new MockController(
        new MockService({
          userRepository: userRepo,
          orderRepository: orderRepo,
          deliveryRepository: deliveryRepo,
        })
      ),
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('congela las constantes de pedidos, prioridades, entregas y límites de mocking', () => {
    for (const dict of [ORDER_STATUS, ORDER_PRIORITY, DELIVERY_STATUS, MOCK_LIMITS]) {
      assert.equal(Object.isFrozen(dict), true);
    }
    assert.equal(USER_ROLES.DELIVERY, 'DELIVERY');
  });

  it('los documentos generados pasan la validación real de esquemas de Mongoose', async () => {
    const customer = generateMockUser({ role: USER_ROLES.USER, includePassword: true });
    const courier = generateMockCourier({ includePassword: true });
    const order = generateMockOrder({ customerId: customer._id });
    const delivery = generateMockDelivery({ order, courierIds: [courier._id] });

    await new UserModel(customer).validate();
    await new UserModel(courier).validate();
    await new OrderModel(order).validate();
    await new DeliveryModel(delivery).validate();
  });

  it('GET /api/mocks/* genera datos simulados válidos sin guardarlos en la base de datos', async () => {
    const usersRes = await fetch(`${baseUrl}/api/mocks/users?qty=4`);
    assert.equal(usersRes.status, HTTP_STATUS.OK);
    const usersBody = await usersRes.json();
    assert.equal(usersBody.count, 4);
    for (const user of usersBody.data) {
      assert.equal(Object.values(USER_ROLES).includes(user.role), true);
      assert.equal(user.status, USER_STATUS.ACTIVE);
      assert.equal('password' in user, false);
    }

    const couriersRes = await fetch(`${baseUrl}/api/mocks/couriers?qty=3`);
    assert.equal(couriersRes.status, HTTP_STATUS.OK);
    const couriersBody = await couriersRes.json();
    assert.equal(couriersBody.count, 3);
    for (const courier of couriersBody.data) {
      assert.equal(courier.role, USER_ROLES.DELIVERY);
    }

    const ordersRes = await fetch(`${baseUrl}/api/mocks/orders?qty=5`);
    assert.equal(ordersRes.status, HTTP_STATUS.OK);
    const ordersBody = await ordersRes.json();
    assert.equal(ordersBody.count, 5);
    for (const order of ordersBody.data) {
      assert.equal(Object.values(ORDER_STATUS).includes(order.status), true);
      assert.equal(Object.values(ORDER_PRIORITY).includes(order.priority), true);
      assert.ok(order.totalAmount > 0);
      assert.match(order.customer, /^[0-9a-f]{24}$/);
    }

    const deliveriesRes = await fetch(`${baseUrl}/api/mocks/deliveries?qty=4`);
    assert.equal(deliveriesRes.status, HTTP_STATUS.OK);
    const deliveriesBody = await deliveriesRes.json();
    assert.equal(deliveriesBody.count, 4);

    const rootMocksRes = await fetch(
      `${baseUrl}/api/mocks?users=4&couriers=2&orders=12`
    );
    assert.equal(rootMocksRes.status, HTTP_STATUS.OK);
    const { data: dataset } = await rootMocksRes.json();

    const userIds = new Set(dataset.users.map((u) => u._id));
    const courierIds = new Set(dataset.couriers.map((c) => c._id));
    const orderIds = new Set(dataset.orders.map((o) => o._id));

    for (const order of dataset.orders) {
      assert.equal(userIds.has(order.customer), true);
    }

    for (const delivery of dataset.deliveries) {
      assert.equal(orderIds.has(delivery.order), true);
      assert.equal(Object.values(DELIVERY_STATUS).includes(delivery.status), true);
      if (delivery.status === DELIVERY_STATUS.PENDING_ASSIGNMENT) {
        assert.equal(delivery.courier, null);
      } else {
        assert.equal(courierIds.has(delivery.courier), true);
      }
    }

    // Ninguna consulta GET /api/mocks persistió registros en los repositorios
    assert.equal(userRepo.items.size, 0);
    assert.equal(orderRepo.items.size, 0);
    assert.equal(deliveryRepo.items.size, 0);
  });

  it('rechaza cantidades inválidas, rangos excedidos o pedidos sin clientes con 400 Bad Request', async () => {
    const zeroRes = await fetch(`${baseUrl}/api/mocks/users?qty=0`);
    assert.equal(zeroRes.status, HTTP_STATUS.BAD_REQUEST);

    const overflowRes = await fetch(
      `${baseUrl}/api/mocks/seed?qty=${MOCK_LIMITS.MAX_QTY + 1}`,
      { method: 'POST' }
    );
    assert.equal(overflowRes.status, HTTP_STATUS.BAD_REQUEST);

    const orphanOrdersRes = await fetch(`${baseUrl}/api/mocks/seed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users: 0, couriers: 2, orders: 5 }),
    });
    assert.equal(orphanOrdersRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(userRepo.items.size, 0);
  });

  it('POST /api/mocks/seed soporta tanto carga por ?qty como carga relacional controlada respetando roles y vínculos', async () => {
    const seedRes = await fetch(`${baseUrl}/api/mocks/seed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users: 4, couriers: 2, orders: 8 }),
    });

    assert.equal(seedRes.status, HTTP_STATUS.CREATED);
    const seedBody = await seedRes.json();

    assert.deepEqual(seedBody.inserted, {
      users: 4,
      couriers: 2,
      orders: 8,
      deliveries: 8,
      total: 22,
    });

    assert.equal(userRepo.items.size, 6);
    assert.equal(orderRepo.items.size, 8);
    assert.equal(deliveryRepo.items.size, 8);

    for (const storedUser of userRepo.items.values()) {
      assert.match(storedUser.password, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
    }
    for (const returnedUser of [...seedBody.data.users, ...seedBody.data.couriers]) {
      assert.equal('password' in returnedUser, false);
    }

    for (const order of orderRepo.items.values()) {
      const customer = userRepo.items.get(order.customer);
      assert.ok(customer);
      assert.equal(customer.role, USER_ROLES.USER);
    }

    for (const delivery of deliveryRepo.items.values()) {
      const linkedOrder = orderRepo.items.get(delivery.order);
      assert.ok(linkedOrder);
      assert.equal(delivery.destinationAddress, linkedOrder.shippingAddress);

      if (delivery.status === DELIVERY_STATUS.PENDING_ASSIGNMENT) {
        assert.equal(delivery.courier, null);
      } else {
        const courier = userRepo.items.get(delivery.courier);
        assert.ok(courier);
        assert.equal(courier.role, USER_ROLES.DELIVERY);
      }
    }

    // También soporta carga granular de una única colección (ej. solo usuarios)
    const usersOnlyRes = await fetch(`${baseUrl}/api/mocks/seed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users: 3 }),
    });
    assert.equal(usersOnlyRes.status, HTTP_STATUS.CREATED);
    const usersOnlyBody = await usersOnlyRes.json();
    assert.deepEqual(usersOnlyBody.inserted, {
      users: 3,
      couriers: 0,
      orders: 0,
      deliveries: 0,
      total: 3,
    });

    // Verifica lectura posterior por los endpoints reales de negocio
    const persistedCouriersRes = await fetch(
      `${baseUrl}/api/users?role=${USER_ROLES.DELIVERY}`
    );
    const persistedCouriers = await persistedCouriersRes.json();
    assert.equal(persistedCouriers.count, 2);

    const persistedOrdersRes = await fetch(`${baseUrl}/api/orders`);
    const persistedOrders = await persistedOrdersRes.json();
    assert.equal(persistedOrders.count, 8);

    const persistedDeliveriesRes = await fetch(`${baseUrl}/api/deliveries`);
    const persistedDeliveries = await persistedDeliveriesRes.json();
    assert.equal(persistedDeliveries.count, 8);
  });
});
