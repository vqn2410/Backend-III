import mongoose from 'mongoose';
import { DeliveryModel } from '../models/delivery.model.js';

const PUBLIC_PROJECTION = '-__v -isActive';

export class DeliveryRepository {
  async getAll({ status, courier } = {}) {
    const filter = { isActive: true };

    if (status) {
      filter.status = status;
    }

    if (courier !== undefined) {
      if (!mongoose.isValidObjectId(courier)) {
        return [];
      }
      filter.courier = courier;
    }

    return DeliveryModel.find(filter)
      .select(PUBLIC_PROJECTION)
      .populate('order', 'orderNumber status priority totalAmount shippingAddress')
      .populate('courier', 'firstName lastName email role')
      .sort({ createdAt: -1 })
      .lean();
  }

  async getById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return DeliveryModel.findOne({ _id: id, isActive: true })
      .select(PUBLIC_PROJECTION)
      .populate('order', 'orderNumber status priority totalAmount shippingAddress')
      .populate('courier', 'firstName lastName email role')
      .lean();
  }

  async create(deliveryData) {
    const created = await DeliveryModel.create(deliveryData);
    const plain = created.toObject();
    delete plain.__v;
    delete plain.isActive;
    return plain;
  }

  async createMany(deliveriesData) {
    const createdDocs = await DeliveryModel.insertMany(deliveriesData, { ordered: true });
    return createdDocs.map((doc) => {
      const plain = doc.toObject();
      delete plain.__v;
      delete plain.isActive;
      return plain;
    });
  }
}

export const deliveryRepository = new DeliveryRepository();
export default deliveryRepository;
