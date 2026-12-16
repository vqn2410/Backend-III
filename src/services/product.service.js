import { HTTP_STATUS, PRODUCT_STATUS, USER_ROLES } from '../constants/index.js';
import { productRepository as defaultProductRepository } from '../repositories/product.repository.js';
import { AppError } from '../utils/AppError.js';

export class ProductService {
  constructor(repository = defaultProductRepository) {
    this.productRepository = repository;
  }

  resolveStatus(stock, requestedStatus) {
    if (requestedStatus === PRODUCT_STATUS.DISCONTINUED) {
      return PRODUCT_STATUS.DISCONTINUED;
    }

    return stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;
  }

  async getProducts({ category, includeOutOfStock = false } = {}) {
    const products = await this.productRepository.getAll({ category });

    if (includeOutOfStock) {
      return products;
    }

    return products.filter(
      (product) => product.stock > 0 && product.status === PRODUCT_STATUS.AVAILABLE
    );
  }

  async getProductById(id) {
    const product = await this.productRepository.getById(id);

    if (!product) {
      throw new AppError('Producto no encontrado.', HTTP_STATUS.NOT_FOUND);
    }

    return product;
  }

  async createProduct(payload = {}) {
    const { title, description = '', sku, category, price, stock = 0, status } = payload;

    if (!title || !String(title).trim()) {
      throw new AppError('El campo "title" es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!sku || !String(sku).trim()) {
      throw new AppError('El campo "sku" es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!category || !String(category).trim()) {
      throw new AppError('El campo "category" es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      throw new AppError(
        'El campo "price" debe ser un número mayor o igual a 0.',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const numericStock = Number(stock);
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      throw new AppError(
        'El campo "stock" debe ser un entero mayor o igual a 0.',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (status !== undefined && !Object.values(PRODUCT_STATUS).includes(status)) {
      throw new AppError(
        `Estado de producto inválido. Valores permitidos: ${Object.values(PRODUCT_STATUS).join(', ')}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const normalizedSku = String(sku).trim().toUpperCase();
    const existing = await this.productRepository.getBySku(normalizedSku);

    if (existing) {
      throw new AppError(
        `Ya existe un producto registrado con el SKU "${normalizedSku}".`,
        HTTP_STATUS.CONFLICT
      );
    }

    return this.productRepository.create({
      title: String(title).trim(),
      description: String(description).trim(),
      sku: normalizedSku,
      category: String(category).trim(),
      price: numericPrice,
      stock: numericStock,
      status: this.resolveStatus(numericStock, status),
    });
  }

  async updateProduct(id, payload = {}) {
    const current = await this.getProductById(id);
    const updates = {};

    if (payload.title !== undefined) {
      if (!String(payload.title).trim()) {
        throw new AppError('El campo "title" no puede estar vacío.', HTTP_STATUS.BAD_REQUEST);
      }
      updates.title = String(payload.title).trim();
    }

    if (payload.description !== undefined) {
      updates.description = String(payload.description).trim();
    }

    if (payload.category !== undefined) {
      if (!String(payload.category).trim()) {
        throw new AppError('El campo "category" no puede estar vacío.', HTTP_STATUS.BAD_REQUEST);
      }
      updates.category = String(payload.category).trim();
    }

    if (payload.price !== undefined) {
      const numericPrice = Number(payload.price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        throw new AppError(
          'El campo "price" debe ser un número mayor o igual a 0.',
          HTTP_STATUS.BAD_REQUEST
        );
      }
      updates.price = numericPrice;
    }

    let nextStock = current.stock;
    if (payload.stock !== undefined) {
      const numericStock = Number(payload.stock);
      if (!Number.isInteger(numericStock) || numericStock < 0) {
        throw new AppError(
          'El campo "stock" debe ser un entero mayor o igual a 0.',
          HTTP_STATUS.BAD_REQUEST
        );
      }
      nextStock = numericStock;
      updates.stock = numericStock;
    }

    if (payload.status !== undefined && !Object.values(PRODUCT_STATUS).includes(payload.status)) {
      throw new AppError(
        `Estado de producto inválido. Valores permitidos: ${Object.values(PRODUCT_STATUS).join(', ')}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (payload.stock !== undefined || payload.status !== undefined) {
      const targetStatus =
        payload.status !== undefined
          ? payload.status
          : current.status === PRODUCT_STATUS.DISCONTINUED
            ? PRODUCT_STATUS.DISCONTINUED
            : undefined;
      updates.status = this.resolveStatus(nextStock, targetStatus);
    }

    return this.productRepository.updateById(id, updates);
  }

  async deleteProduct(id, actorRole = USER_ROLES.ADMIN) {
    if (actorRole !== USER_ROLES.ADMIN) {
      throw new AppError(
        'Solo usuarios con rol ADMIN pueden dar de baja productos.',
        HTTP_STATUS.FORBIDDEN
      );
    }

    const deleted = await this.productRepository.softDeleteById(id);
    if (!deleted) {
      throw new AppError('Producto no encontrado.', HTTP_STATUS.NOT_FOUND);
    }

    return deleted;
  }
}

export const productService = new ProductService();
export default productService;
