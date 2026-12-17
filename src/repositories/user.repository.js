import mongoose from 'mongoose';
import { UserModel } from '../models/user.model.js';
import { USER_STATUS } from '../constants/index.js';

const SAFE_USER_PROJECTION = '-password -__v -isActive';

export class UserRepository {
  async getAll({ role, status } = {}) {
    const filter = { isActive: true };

    if (role) {
      filter.role = role;
    }

    if (status) {
      filter.status = status;
    }

    return UserModel.find(filter)
      .select(SAFE_USER_PROJECTION)
      .sort({ createdAt: -1 })
      .lean();
  }

  async getById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return UserModel.findOne({ _id: id, isActive: true })
      .select(SAFE_USER_PROJECTION)
      .lean();
  }

  async getByEmail(email) {
    return UserModel.findOne({ email: String(email).trim().toLowerCase() })
      .select(SAFE_USER_PROJECTION)
      .lean();
  }

  async create(userData) {
    const created = await UserModel.create(userData);
    const plain = created.toObject();
    delete plain.password;
    delete plain.__v;
    delete plain.isActive;
    return plain;
  }

  async createMany(usersData) {
    const createdDocs = await UserModel.insertMany(usersData, { ordered: true });
    return createdDocs.map((doc) => {
      const plain = doc.toObject();
      delete plain.password;
      delete plain.__v;
      delete plain.isActive;
      return plain;
    });
  }

  async updateById(id, updateData) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return UserModel.findOneAndUpdate(
      { _id: id, isActive: true },
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .select(SAFE_USER_PROJECTION)
      .lean();
  }

  async softDeleteById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    return UserModel.findOneAndUpdate(
      { _id: id, isActive: true },
      { $set: { isActive: false, status: USER_STATUS.INACTIVE } },
      { new: true }
    )
      .select(SAFE_USER_PROJECTION)
      .lean();
  }
}

export const userRepository = new UserRepository();
export default userRepository;
