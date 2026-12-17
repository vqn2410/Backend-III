import express from 'express';
import { HTTP_STATUS } from './constants/index.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import defaultApiRouter, { buildApiRouter } from './routes/index.js';

export function createApp(dependencies = {}) {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (_req, res) => {
    res.status(HTTP_STATUS.OK).json({
      status: 'success',
      service: 'ShipNow API',
    });
  });

  const hasCustomControllers = Object.keys(dependencies).length > 0;
  const apiRouter = hasCustomControllers
    ? buildApiRouter(dependencies)
    : defaultApiRouter;

  app.use('/api', apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
