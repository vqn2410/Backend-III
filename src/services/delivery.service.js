import { randomBytes } from 'node:crypto';
import { DELIVERY_STATUS, HTTP_STATUS, USER_ROLES } from '../constants/index.js';
import { deliveryRepository as defaultDeliveryRepository } from '../repositories/delivery.repository.js';
import { orderRepository as defaultOrderRepository } from '../repositories/order.repository.js';
import { userRepository as defaultUserRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';

export class DeliveryService {
  constructor(
    repository = defaultDeliveryRepository,
    orderRepo = defaultOrderRepository,
    userRepo = defaultUserRepository
  ) {
    this.deliveryRepository = repository;
    this.orderRepository = orderRepo;
    this.userRepository = userRepo;
  }

  async getDeliveries({ status, courier } = {}) {
    let normalizedStatus;
    if (status !== undefined) {
      normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
        throw new AppError(
          `Estado de entrega inválido. Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
    }

    return this.deliveryRepository.getAll({ status: normalizedStatus, courier });
  }

  async getDeliveryById(id) {
    const delivery = await this.deliveryRepository.getById(id);
    if (!delivery) {
      throw new AppError('Entrega no encontrada.', HTTP_STATUS.NOT_FOUND);
    }
    return delivery;
  }

  async createDelivery(payload = {}) {
    const {
      order,
      courier = null,
      status = courier ? DELIVERY_STATUS.ASSIGNED : DELIVERY_STATUS.PENDING_ASSIGNMENT,
      estimatedDeliveryAt,
    } = payload;

    const existingOrder = await this.orderRepository.getById(order);
    if (!existingOrder) {
      throw new AppError('El pedido asociado a la entrega no existe.', HTTP_STATUS.BAD_REQUEST);
    }

    const normalizedStatus = String(status).trim().toUpperCase();
    if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
      throw new AppError(
        `Estado de entrega inválido. Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (normalizedStatus !== DELIVERY_STATUS.PENDING_ASSIGNMENT && !courier) {
      throw new AppError(
        `Una entrega en estado ${normalizedStatus} requiere un repartidor asignado.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (courier) {
      const existingCourier = await this.userRepository.getById(courier);
      if (!existingCourier || existingCourier.role !== USER_ROLES.DELIVERY) {
        throw new AppError(
          `El repartidor asignado debe existir y tener rol ${USER_ROLES.DELIVERY}.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
    }

    const estimatedDate = estimatedDeliveryAt
      ? new Date(estimatedDeliveryAt)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    if (Number.isNaN(estimatedDate.getTime())) {
      throw new AppError('La fecha "estimatedDeliveryAt" no es válida.', HTTP_STATUS.BAD_REQUEST);
    }

    return this.deliveryRepository.create({
      trackingCode: `SHP-${randomBytes(4).toString('hex').toUpperCase()}`,
      order,
      courier: normalizedStatus === DELIVERY_STATUS.PENDING_ASSIGNMENT ? null : courier,
      status: normalizedStatus,
      destinationAddress: existingOrder.shippingAddress,
      estimatedDeliveryAt: estimatedDate,
      deliveredAt: normalizedStatus === DELIVERY_STATUS.DELIVERED ? new Date() : null,
    });
  }
}

export const deliveryService = new DeliveryService();
export default deliveryService;
