import mongoose from 'mongoose';
import { OrderModel } from '../models/order.model.js';

const PUBLIC_PROJECTION = '-__v -isActive';

export class OrderRepository {
  async getAll({ status, priority, customer } = {}) {
    const filter = { isActive: true };

    if (status) {
      filter.status = status;
    }

    if (priority) {
      filter.priority = priority;
    }

    if (customer !== undefined) {
      if (!mongoose.isValidObjectId(customer)) {
        return [];
      }
      filter.customer = customer;
    }

    return OrderModel.find(filter)
      .select(PUBLIC_PROJECTION)
      .populate('customer', 'firstName lastName email role')
      .sort({ createdAt: -1 })
      .lean();
  }

  async getById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return OrderModel.findOne({ _id: id, isActive: true })
      .select(PUBLIC_PROJECTION)
      .populate('customer', 'firstName lastName email role')
      .lean();
  }

  async create(orderData) {
    const created = await OrderModel.create(orderData);
    const plain = created.toObject();
    delete plain.__v;
    delete plain.isActive;
    return plain;
  }

  async createMany(ordersData) {
    const createdDocs = await OrderModel.insertMany(ordersData, { ordered: true });
    return createdDocs.map((doc) => {
      const plain = doc.toObject();
      delete plain.__v;
      delete plain.isActive;
      return plain;
    });
  }
}

export const orderRepository = new OrderRepository();
export default orderRepository;
