import { Router } from 'express';
import { mockController } from '../controllers/mock.controller.js';

export function buildMockRouter(controller = mockController) {
  const router = Router();

  router.get('/users', controller.getUsers);
  router.get('/couriers', controller.getCouriers);
  router.get('/orders', controller.getOrders);
  router.get('/deliveries', controller.getDeliveries);
  router.get('/dataset', controller.getDataset);
  router.post('/seed', controller.seed);

  return router;
}

export default buildMockRouter();
