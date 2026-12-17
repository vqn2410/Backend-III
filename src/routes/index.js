import { Router } from 'express';
import defaultDeliveryRouter, { buildDeliveryRouter } from './delivery.routes.js';
import defaultMockRouter, { buildMockRouter } from './mock.routes.js';
import defaultOrderRouter, { buildOrderRouter } from './order.routes.js';
import defaultProductRouter, { buildProductRouter } from './product.routes.js';
import defaultUserRouter, { buildUserRouter } from './user.routes.js';

export function buildApiRouter({
  productController,
  userController,
  orderController,
  deliveryController,
  mockController,
} = {}) {
  const router = Router();

  router.use(
    '/products',
    productController ? buildProductRouter(productController) : defaultProductRouter
  );
  router.use(
    '/users',
    userController ? buildUserRouter(userController) : defaultUserRouter
  );
  router.use(
    '/orders',
    orderController ? buildOrderRouter(orderController) : defaultOrderRouter
  );
  router.use(
    '/deliveries',
    deliveryController ? buildDeliveryRouter(deliveryController) : defaultDeliveryRouter
  );
  router.use(
    '/mocks',
    mockController ? buildMockRouter(mockController) : defaultMockRouter
  );

  return router;
}

export default buildApiRouter();
