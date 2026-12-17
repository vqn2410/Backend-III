import { Router } from 'express';
import { orderController } from '../controllers/order.controller.js';

export function buildOrderRouter(controller = orderController) {
  const router = Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);

  return router;
}

export default buildOrderRouter();
