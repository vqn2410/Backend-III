import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';

export function buildUserRouter(controller = userController) {
  const router = Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}

export default buildUserRouter();
