import { Router } from 'express';
import defaultProductRouter, { buildProductRouter } from './product.routes.js';
import defaultUserRouter, { buildUserRouter } from './user.routes.js';

export function buildApiRouter({ productController, userController } = {}) {
  const router = Router();

  router.use(
    '/products',
    productController ? buildProductRouter(productController) : defaultProductRouter
  );
  router.use(
    '/users',
    userController ? buildUserRouter(userController) : defaultUserRouter
  );

  return router;
}

export default buildApiRouter();
