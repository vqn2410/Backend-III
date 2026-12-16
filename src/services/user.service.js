import { HTTP_STATUS, USER_ROLES, USER_STATUS } from '../constants/index.js';
import { userRepository as defaultUserRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from '../utils/password.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class UserService {
  constructor(repository = defaultUserRepository) {
    this.userRepository = repository;
  }

  validateRole(role) {
    const allowedRoles = Object.values(USER_ROLES);
    if (!allowedRoles.includes(role)) {
      throw new AppError(
        `Rol inválido. Valores permitidos: ${allowedRoles.join(', ')}.`,
        HTTP_STATUS.BAD_REQUEST
      );
    }
  }

  async getUsers({ role } = {}) {
    if (role !== undefined) {
      const normalizedRole = String(role).trim().toUpperCase();
      this.validateRole(normalizedRole);
      return this.userRepository.getAll({ role: normalizedRole });
    }

    return this.userRepository.getAll();
  }

  async getUserById(id) {
    const user = await this.userRepository.getById(id);

    if (!user) {
      throw new AppError('Usuario no encontrado.', HTTP_STATUS.NOT_FOUND);
    }

    return user;
  }

  async createUser(payload = {}) {
    const {
      firstName,
      lastName,
      email,
      password,
      role = USER_ROLES.USER,
    } = payload;

    if (!firstName || !String(firstName).trim()) {
      throw new AppError('El campo "firstName" es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!lastName || !String(lastName).trim()) {
      throw new AppError('El campo "lastName" es obligatorio.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      throw new AppError('El campo "email" debe tener un formato válido.', HTTP_STATUS.BAD_REQUEST);
    }

    if (!password || String(password).length < 8) {
      throw new AppError(
        'El campo "password" debe tener al menos 8 caracteres.',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const normalizedRole = String(role).trim().toUpperCase();
    this.validateRole(normalizedRole);

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await this.userRepository.getByEmail(normalizedEmail);

    if (existing) {
      throw new AppError(
        `Ya existe un usuario registrado con el email "${normalizedEmail}".`,
        HTTP_STATUS.CONFLICT
      );
    }

    return this.userRepository.create({
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: normalizedEmail,
      password: hashPassword(String(password)),
      role: normalizedRole,
      status: USER_STATUS.ACTIVE,
    });
  }

  async updateUser(id, payload = {}) {
    const current = await this.getUserById(id);
    const updates = {};

    if (payload.firstName !== undefined) {
      if (!String(payload.firstName).trim()) {
        throw new AppError('El campo "firstName" no puede estar vacío.', HTTP_STATUS.BAD_REQUEST);
      }
      updates.firstName = String(payload.firstName).trim();
    }

    if (payload.lastName !== undefined) {
      if (!String(payload.lastName).trim()) {
        throw new AppError('El campo "lastName" no puede estar vacío.', HTTP_STATUS.BAD_REQUEST);
      }
      updates.lastName = String(payload.lastName).trim();
    }

    if (payload.email !== undefined) {
      const normalizedEmail = String(payload.email).trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        throw new AppError('El campo "email" debe tener un formato válido.', HTTP_STATUS.BAD_REQUEST);
      }

      if (normalizedEmail !== current.email) {
        const existing = await this.userRepository.getByEmail(normalizedEmail);
        if (existing) {
          throw new AppError(
            `Ya existe un usuario registrado con el email "${normalizedEmail}".`,
            HTTP_STATUS.CONFLICT
          );
        }
      }

      updates.email = normalizedEmail;
    }

    if (payload.password !== undefined) {
      if (String(payload.password).length < 8) {
        throw new AppError(
          'El campo "password" debe tener al menos 8 caracteres.',
          HTTP_STATUS.BAD_REQUEST
        );
      }
      updates.password = hashPassword(String(payload.password));
    }

    if (payload.role !== undefined) {
      const normalizedRole = String(payload.role).trim().toUpperCase();
      this.validateRole(normalizedRole);
      updates.role = normalizedRole;
    }

    if (payload.status !== undefined) {
      const normalizedStatus = String(payload.status).trim().toUpperCase();
      const allowedStatuses = Object.values(USER_STATUS);
      if (!allowedStatuses.includes(normalizedStatus)) {
        throw new AppError(
          `Estado de usuario inválido. Valores permitidos: ${allowedStatuses.join(', ')}.`,
          HTTP_STATUS.BAD_REQUEST
        );
      }
      updates.status = normalizedStatus;
    }

    return this.userRepository.updateById(id, updates);
  }

  async deleteUser(id, actorRole = USER_ROLES.ADMIN) {
    if (actorRole !== USER_ROLES.ADMIN) {
      throw new AppError(
        'Solo usuarios con rol ADMIN pueden desactivar cuentas.',
        HTTP_STATUS.FORBIDDEN
      );
    }

    const deleted = await this.userRepository.softDeleteById(id);
    if (!deleted) {
      throw new AppError('Usuario no encontrado.', HTTP_STATUS.NOT_FOUND);
    }

    return deleted;
  }
}

export const userService = new UserService();
export default userService;
