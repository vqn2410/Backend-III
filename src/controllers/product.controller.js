import { HTTP_STATUS, USER_ROLES } from '../constants/index.js';
import { productService as defaultProductService } from '../services/product.service.js';

export class ProductController {
  constructor(service = defaultProductService) {
    this.productService = service;
  }

  getAll = async (req, res, next) => {
    try {
      const includeOutOfStock = req.query.includeOutOfStock === 'true';
      const products = await this.productService.getProducts({
        category: req.query.category,
        includeOutOfStock,
      });

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: products.length,
        data: products,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const product = await this.productService.getProductById(req.params.id);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const product = await this.productService.createProduct(req.body);

      res.status(HTTP_STATUS.CREATED).json({
        status: 'success',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const product = await this.productService.updateProduct(req.params.id, req.body);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      const actorRole = req.headers['x-user-role']
        ? String(req.headers['x-user-role']).trim().toUpperCase()
        : USER_ROLES.ADMIN;

      const deleted = await this.productService.deleteProduct(req.params.id, actorRole);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        message: 'Producto dado de baja correctamente.',
        data: deleted,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const productController = new ProductController();
export default productController;
