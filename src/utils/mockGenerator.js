import { randomBytes } from 'node:crypto';
import { fakerES as faker } from '@faker-js/faker';
import {
  DELIVERY_STATUS,
  ORDER_PRIORITY,
  ORDER_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/index.js';
import { hashPassword } from './password.js';

const MOCK_PASSWORD_HASH = hashPassword('ShipNow1234');
const ALL_USER_ROLES = Object.values(USER_ROLES);
const ALL_ORDER_STATUSES = Object.values(ORDER_STATUS);
const ALL_ORDER_PRIORITIES = Object.values(ORDER_PRIORITY);

function uniqueSuffix() {
  return randomBytes(4).toString('hex');
}

export function generateMockUser({ role, includePassword = false } = {}) {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const resolvedRole = role || faker.helpers.arrayElement(ALL_USER_ROLES);
  const slug = `${firstName}.${lastName}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9.]/g, '')
    .replace(/\.+/g, '.')
    .replace(/^\.|\.$/g, '')
    .toLowerCase();

  const now = new Date();
  const user = {
    _id: faker.database.mongodbObjectId(),
    firstName,
    lastName,
    email: `${slug}.${uniqueSuffix()}@shipnow.test`,
    role: resolvedRole,
    status: USER_STATUS.ACTIVE,
    createdAt: now,
    updatedAt: now,
  };

  if (includePassword) {
    user.password = MOCK_PASSWORD_HASH;
  }

  return user;
}

export function generateMockCourier({ includePassword = false } = {}) {
  return generateMockUser({
    role: USER_ROLES.DELIVERY,
    includePassword,
  });
}

export function generateMockOrder({ customerId } = {}) {
  const itemCount = faker.number.int({ min: 1, max: 3 });
  const items = Array.from({ length: itemCount }, () => {
    const quantity = faker.number.int({ min: 1, max: 4 });
    const unitPrice = Number(faker.commerce.price({ min: 1200, max: 18000, dec: 2 }));
    return {
      description: faker.commerce.productName(),
      quantity,
      unitPrice,
    };
  });

  const totalAmount = Number(
    items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0).toFixed(2)
  );

  const now = new Date();

  return {
    _id: faker.database.mongodbObjectId(),
    orderNumber: `ORD-${uniqueSuffix().toUpperCase()}`,
    customer: customerId || faker.database.mongodbObjectId(),
    items,
    totalAmount,
    shippingAddress: `${faker.location.streetAddress()}, ${faker.location.city()}`,
    status: faker.helpers.arrayElement(ALL_ORDER_STATUSES),
    priority: faker.helpers.arrayElement(ALL_ORDER_PRIORITIES),
    createdAt: now,
    updatedAt: now,
  };
}

function resolveDeliveryStatusFromOrder(orderStatus, hasCouriers) {
  if (!hasCouriers || orderStatus === ORDER_STATUS.PENDING) {
    return DELIVERY_STATUS.PENDING_ASSIGNMENT;
  }

  switch (orderStatus) {
    case ORDER_STATUS.CONFIRMED:
      return faker.helpers.arrayElement([
        DELIVERY_STATUS.PENDING_ASSIGNMENT,
        DELIVERY_STATUS.ASSIGNED,
      ]);
    case ORDER_STATUS.IN_TRANSIT:
      return DELIVERY_STATUS.IN_TRANSIT;
    case ORDER_STATUS.DELIVERED:
      return DELIVERY_STATUS.DELIVERED;
    case ORDER_STATUS.CANCELLED:
      return faker.helpers.arrayElement([
        DELIVERY_STATUS.PENDING_ASSIGNMENT,
        DELIVERY_STATUS.FAILED,
      ]);
    default:
      return DELIVERY_STATUS.PENDING_ASSIGNMENT;
  }
}

export function generateMockDelivery({ order, courierIds = [] } = {}) {
  const sourceOrder = order || generateMockOrder();
  const hasCouriers = Array.isArray(courierIds) && courierIds.length > 0;
  const status = resolveDeliveryStatusFromOrder(sourceOrder.status, hasCouriers);

  const courier =
    status === DELIVERY_STATUS.PENDING_ASSIGNMENT
      ? null
      : faker.helpers.arrayElement(courierIds);

  const now = new Date();
  const estimatedDeliveryAt = new Date(
    now.getTime() + faker.number.int({ min: 2, max: 48 }) * 60 * 60 * 1000
  );

  return {
    _id: faker.database.mongodbObjectId(),
    trackingCode: `SHP-${uniqueSuffix().toUpperCase()}`,
    order: sourceOrder._id,
    courier,
    status,
    destinationAddress: sourceOrder.shippingAddress,
    estimatedDeliveryAt,
    deliveredAt: status === DELIVERY_STATUS.DELIVERED ? now : null,
    createdAt: now,
    updatedAt: now,
  };
}
