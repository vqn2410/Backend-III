import { HTTP_STATUS, USER_ROLES } from '../constants/index.js';
import { userService as defaultUserService } from '../services/user.service.js';

export class UserController {
  constructor(service = defaultUserService) {
    this.userService = service;
  }

  getAll = async (req, res, next) => {
    try {
      const users = await this.userService.getUsers({
        role: req.query.role,
      });

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        count: users.length,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const user = await this.userService.getUserById(req.params.id);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const user = await this.userService.createUser(req.body);

      res.status(HTTP_STATUS.CREATED).json({
        status: 'success',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const user = await this.userService.updateUser(req.params.id, req.body);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      const actorRole = req.headers['x-user-role']
        ? String(req.headers['x-user-role']).trim().toUpperCase()
        : USER_ROLES.ADMIN;

      const deleted = await this.userService.deleteUser(req.params.id, actorRole);

      res.status(HTTP_STATUS.OK).json({
        status: 'success',
        message: 'Usuario desactivado correctamente.',
        data: deleted,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const userController = new UserController();
export default userController;
