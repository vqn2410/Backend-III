import { Router } from 'express';
import { deliveryController } from '../controllers/delivery.controller.js';

export function buildDeliveryRouter(controller = deliveryController) {
  const router = Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);

  return router;
}

export default buildDeliveryRouter();
