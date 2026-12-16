import mongoose from 'mongoose';
import { ProductModel } from '../models/product.model.js';
import { PRODUCT_STATUS } from '../constants/index.js';

const PUBLIC_PROJECTION = '-__v -isActive';

export class ProductRepository {
  async getAll({ category, status } = {}) {
    const filter = { isActive: true };

    if (category) {
      filter.category = String(category).trim();
    }

    if (status) {
      filter.status = status;
    }

    return ProductModel.find(filter)
      .select(PUBLIC_PROJECTION)
      .sort({ createdAt: -1 })
      .lean();
  }

  async getById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return ProductModel.findOne({ _id: id, isActive: true })
      .select(PUBLIC_PROJECTION)
      .lean();
  }

  async getBySku(sku) {
    return ProductModel.findOne({ sku: String(sku).trim().toUpperCase() })
      .select(PUBLIC_PROJECTION)
      .lean();
  }

  async create(productData) {
    const created = await ProductModel.create(productData);
    const plain = created.toObject();
    delete plain.__v;
    delete plain.isActive;
    return plain;
  }

  async updateById(id, updateData) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return ProductModel.findOneAndUpdate(
      { _id: id, isActive: true },
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .select(PUBLIC_PROJECTION)
      .lean();
  }

  async softDeleteById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return ProductModel.findOneAndUpdate(
      { _id: id, isActive: true },
      { $set: { isActive: false, status: PRODUCT_STATUS.DISCONTINUED } },
      { new: true }
    )
      .select(PUBLIC_PROJECTION)
      .lean();
  }
}

export const productRepository = new ProductRepository();
export default productRepository;
