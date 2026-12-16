import { Router } from 'express';
import { productController } from '../controllers/product.controller.js';

export function buildProductRouter(controller = productController) {
  const router = Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}

export default buildProductRouter();
