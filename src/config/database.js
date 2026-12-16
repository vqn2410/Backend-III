import mongoose from 'mongoose';
import { envConfig } from './env.config.js';

export async function connectDatabase() {
  await mongoose.connect(envConfig.mongodbUri);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
