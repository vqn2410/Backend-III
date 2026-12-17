import { HTTP_STATUS } from '../constants/index.js';
import { orderService as defaultOrderService } from '../services/order.service.js';

export class OrderController {
  constructor(service = defaultOrderService) {
    this.orderService = service;
  }

  getAll = async (req, res, next) => {
    try {
      const orders = await this.orderService.getOrders({
        status: req.query.status,
        priority: req.query.priority,
        customer: req.query.customer,
      });

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const order = await this.orderService.getOrderById(req.params.id);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        data: order,
      });
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const order = await this.orderService.createOrder(req.body);

      res.status(HTTP_STATUS.CREATED).json({
        status: 'success',
        data: order,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const orderController = new OrderController();
export default orderController;
