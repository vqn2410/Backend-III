import { HTTP_STATUS } from '../constants/index.js';
import { deliveryService as defaultDeliveryService } from '../services/delivery.service.js';

export class DeliveryController {
  constructor(service = defaultDeliveryService) {
    this.deliveryService = service;
  }

  getAll = async (req, res, next) => {
    try {
      const deliveries = await this.deliveryService.getDeliveries({
        status: req.query.status,
        courier: req.query.courier,
      });

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: deliveries.length,
        data: deliveries,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const delivery = await this.deliveryService.getDeliveryById(req.params.id);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        data: delivery,
      });
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const delivery = await this.deliveryService.createDelivery(req.body);

      res.status(HTTP_STATUS.CREATED).json({
        status: 'success',
        data: delivery,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const deliveryController = new DeliveryController();
export default deliveryController;
