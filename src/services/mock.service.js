import { HTTP_STATUS, MOCK_LIMITS, USER_ROLES } from '../constants/index.js';
import { deliveryRepository as defaultDeliveryRepository } from '../repositories/delivery.repository.js';
import { orderRepository as defaultOrderRepository } from '../repositories/order.repository.js';
import { userRepository as defaultUserRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';
import {
  generateMockCourier,
  generateMockDelivery,
  generateMockOrder,
  generateMockUser,
} from '../utils/mockGenerator.js';

export class MockService {
  constructor({
    userRepository = defaultUserRepository,
    orderRepository = defaultOrderRepository,
    deliveryRepository = defaultDeliveryRepository,
  } = {}) {
    this.userRepository = userRepository;
    this.orderRepository = orderRepository;
    this.deliveryRepository = deliveryRepository;
  }

  parseQuantity(
    rawValue,
    fieldName = 'qty',
    defaultValue = MOCK_LIMITS.DEFAULT_QTY,
    minAllowed = MOCK_LIMITS.MIN_QTY
  ) {
    if (rawValue === undefined || rawValue === '') {
      return defaultValue;
    }

    const parsed = Number(rawValue);
    if (
      !Number.isInteger(parsed) ||
      parsed < minAllowed ||
      parsed > MOCK_LIMITS.MAX_QTY
    ) {
      throw new AppError(
        `El parámetro "${fieldName}" debe ser un entero entre ${minAllowed} y ${MOCK_LIMITS.MAX_QTY}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    return parsed;
  }

  getMockUsers(rawQty) {
    const qty = this.parseQuantity(rawQty, 'qty');
    return Array.from({ length: qty }, () => generateMockUser());
  }

  getMockCouriers(rawQty) {
    const qty = this.parseQuantity(rawQty, 'qty');
    return Array.from({ length: qty }, () => generateMockCourier());
  }

  getMockOrders(rawQty) {
    const qty = this.parseQuantity(rawQty, 'qty');
    const customerCount = Math.max(1, Math.ceil(qty / 2));
    const customers = Array.from({ length: customerCount }, () =>
      generateMockUser({ role: USER_ROLES.USER })
    );

    return Array.from({ length: qty }, (_, index) =>
      generateMockOrder({
        customerId: customers[index % customers.length]._id,
      })
    );
  }

  getMockDeliveries(rawQty) {
    const qty = this.parseQuantity(rawQty, 'qty');
    const orders = this.getMockOrders(qty);
    const courierCount = Math.max(1, Math.ceil(qty / 2));
    const couriers = Array.from({ length: courierCount }, () => generateMockCourier());
    const courierIds = couriers.map((courier) => courier._id);

    return orders.map((order) => generateMockDelivery({ order, courierIds }));
  }

  getMockDataset({ users, couriers, orders } = {}) {
    const usersCount = this.parseQuantity(users, 'users');
    const couriersCount = this.parseQuantity(
      couriers,
      'couriers',
      Math.max(1, Math.ceil(usersCount / 2))
    );
    const ordersCount = this.parseQuantity(orders, 'orders', usersCount);

    const mockUsers = Array.from({ length: usersCount }, () =>
      generateMockUser({ role: USER_ROLES.USER })
    );
    const mockCouriers = Array.from({ length: couriersCount }, () => generateMockCourier());
    const courierIds = mockCouriers.map((courier) => courier._id);

    const mockOrders = Array.from({ length: ordersCount }, (_, index) =>
      generateMockOrder({
        customerId: mockUsers[index % mockUsers.length]._id,
      })
    );

    const mockDeliveries = mockOrders.map((order) =>
      generateMockDelivery({ order, courierIds })
    );

    return {
      users: mockUsers,
      couriers: mockCouriers,
      orders: mockOrders,
      deliveries: mockDeliveries,
    };
  }

  async seedDatabase({ qty, users, couriers, orders } = {}) {
    const hasGranularParams =
      users !== undefined || couriers !== undefined || orders !== undefined;

    const baseQty =
      qty !== undefined ? this.parseQuantity(qty, 'qty') : MOCK_LIMITS.DEFAULT_QTY;

    const usersCount = hasGranularParams
      ? this.parseQuantity(users, 'users', 0, 0)
      : baseQty;
    const couriersCount = hasGranularParams
      ? this.parseQuantity(couriers, 'couriers', 0, 0)
      : Math.max(1, Math.ceil(baseQty / 2));
    const ordersCount = hasGranularParams
      ? this.parseQuantity(orders, 'orders', 0, 0)
      : baseQty;

    if (usersCount + couriersCount + ordersCount === 0) {
      throw new AppError(
        'Debes indicar al menos 1 registro para insertar en la base de datos.',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (ordersCount > 0 && usersCount === 0) {
      throw new AppError(
        'Para generar pedidos de prueba se requiere insertar al menos 1 usuario cliente ("users" >= 1).',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const rawCustomers = Array.from({ length: usersCount }, () =>
      generateMockUser({ role: USER_ROLES.USER, includePassword: true })
    );
    const rawCouriers = Array.from({ length: couriersCount }, () =>
      generateMockCourier({ includePassword: true })
    );

    const insertedUsers =
      rawCustomers.length > 0 ? await this.userRepository.createMany(rawCustomers) : [];
    const insertedCouriers =
      rawCouriers.length > 0 ? await this.userRepository.createMany(rawCouriers) : [];
    const courierIds = insertedCouriers.map((courier) => courier._id);

    const rawOrders = Array.from({ length: ordersCount }, (_, index) =>
      generateMockOrder({
        customerId: insertedUsers[index % insertedUsers.length]._id,
      })
    );
    const insertedOrders =
      rawOrders.length > 0 ? await this.orderRepository.createMany(rawOrders) : [];

    const rawDeliveries = insertedOrders.map((order) =>
      generateMockDelivery({ order, courierIds })
    );
    const insertedDeliveries =
      rawDeliveries.length > 0
        ? await this.deliveryRepository.createMany(rawDeliveries)
        : [];

    return {
      inserted: {
        users: insertedUsers.length,
        couriers: insertedCouriers.length,
        orders: insertedOrders.length,
        deliveries: insertedDeliveries.length,
        total:
          insertedUsers.length +
          insertedCouriers.length +
          insertedOrders.length +
          insertedDeliveries.length,
      },
      data: {
        users: insertedUsers,
        couriers: insertedCouriers,
        orders: insertedOrders,
        deliveries: insertedDeliveries,
      },
    };
  }
}

export const mockService = new MockService();
export default mockService;
