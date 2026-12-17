import { HTTP_STATUS } from '../constants/index.js';
import { mockService as defaultMockService } from '../services/mock.service.js';

export class MockController {
  constructor(service = defaultMockService) {
    this.mockService = service;
  }

  getUsers = (req, res, next) => {
    try {
      const users = this.mockService.getMockUsers(req.query.qty);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: users.length,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  };

  getCouriers = (req, res, next) => {
    try {
      const couriers = this.mockService.getMockCouriers(req.query.qty);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: couriers.length,
        data: couriers,
      });
    } catch (error) {
      next(error);
    }
  };

  getOrders = (req, res, next) => {
    try {
      const orders = this.mockService.getMockOrders(req.query.qty);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  };

  getDeliveries = (req, res, next) => {
    try {
      const deliveries = this.mockService.getMockDeliveries(req.query.qty);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: deliveries.length,
        data: deliveries,
      });
    } catch (error) {
      next(error);
    }
  };

  getDataset = (req, res, next) => {
    try {
      const dataset = this.mockService.getMockDataset({
        users: req.query.users,
        couriers: req.query.couriers,
        orders: req.query.orders,
      });

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        counts: {
          users: dataset.users.length,
          couriers: dataset.couriers.length,
          orders: dataset.orders.length,
          deliveries: dataset.deliveries.length,
        },
        data: dataset,
      });
    } catch (error) {
      next(error);
    }
  };

  seed = async (req, res, next) => {
    try {
      const result = await this.mockService.seedDatabase({
        qty: req.query.qty ?? req.body?.qty,
        users: req.query.users ?? req.body?.users,
        couriers: req.query.couriers ?? req.body?.couriers,
        orders: req.query.orders ?? req.body?.orders,
      });

      res.status(HTTP_STATUS.CREATED).json({
        status: 'success',
        message: 'Datos de prueba insertados de forma controlada en MongoDB.',
        inserted: result.inserted,
        data: result.data,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const mockController = new MockController();
export default mockController;
