import { randomBytes } from 'node:crypto';
import { HTTP_STATUS, ORDER_PRIORITY, ORDER_STATUS } from '../constants/index.js';
import { orderRepository as defaultOrderRepository } from '../repositories/order.repository.js';
import { userRepository as defaultUserRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';

export class OrderService {
  constructor(
    repository = defaultOrderRepository,
    userRepo = defaultUserRepository
  ) {
    this.orderRepository = repository;
    this.userRepository = userRepo;
  }

  async getOrders({ status, priority, customer } = {}) {
    let normalizedStatus;
    if (status !== undefined) {
      normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
        throw new AppError(
          `Estado de pedido inválido. Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
    }

    let normalizedPriority;
    if (priority !== undefined) {
      normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(ORDER_PRIORITY).includes(normalizedPriority)) {
        throw new AppError(
          `Prioridad inválida. Valores permitidos: ${Object.values(ORDER_PRIORITY).join(', ')}.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
    }

    return this.orderRepository.getAll({
      status: normalizedStatus,
      priority: normalizedPriority,
      customer,
    });
  }

  async getOrderById(id) {
    const order = await this.orderRepository.getById(id);
    if (!order) {
      throw new AppError('Pedido no encontrado.', HTTP_STATUS.NOT_FOUND);
    }
    return order;
  }

  async createOrder(payload = {}) {
    const {
      customer,
      items,
      shippingAddress,
      priority = ORDER_PRIORITY.NORMAL,
      status = ORDER_STATUS.PENDING,
    } = payload;

    const existingCustomer = await this.userRepository.getById(customer);
    if (!existingCustomer) {
      throw new AppError('El usuario cliente asociado al pedido no existe.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('El pedido debe incluir al menos un ítem.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!shippingAddress || !String(shippingAddress).trim()) {
      throw new AppError('El campo "shippingAddress" es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    }

    const normalizedPriority = String(priority).trim().toUpperCase();
    if (!Object.values(ORDER_PRIORITY).includes(normalizedPriority)) {
      throw new AppError(
        `Prioridad inválida. Valores permitidos: ${Object.values(ORDER_PRIORITY).join(', ')}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const normalizedStatus = String(status).trim().toUpperCase();
    if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
      throw new AppError(
        `Estado de pedido inválido. Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const sanitizedItems = items.map((item) => {
      const quantity = Number(item?.quantity);
      const unitPrice = Number(item?.unitPrice);
      if (!item?.description || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new AppError(
          'Cada ítem debe contener description, quantity (entero >= 1) y unitPrice (>= 0).',
          HTTP_STATUS.BAD_REQUEST
        );
      }
      return {
        description: String(item.description).trim(),
        quantity,
        unitPrice,
      };
    });

    const totalAmount = Number(
      sanitizedItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0).toFixed(2)
    );

    const orderNumber = `ORD-${randomBytes(4).toString('hex').toUpperCase()}`;

    return this.orderRepository.create({
      orderNumber,
      customer,
      items: sanitizedItems,
      totalAmount,
      shippingAddress: String(shippingAddress).trim(),
      priority: normalizedPriority,
      status: normalizedStatus,
    });
  }
}

export const orderService = new OrderService();
export default orderService;
