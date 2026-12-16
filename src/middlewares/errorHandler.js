import { HTTP_STATUS } from '../constants/index.js';

export function notFoundHandler(req, res) {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    status: 'error',
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 11000) {
    return res.status(HTTP_STATUS.CONFLICT).json({
      status: 'error',
      message: 'Conflicto de clave única en el recurso solicitado.',
    });
  }

  const statusCode = err?.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message =
    statusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR
      ? 'Error interno del servidor.'
      : err.message;

  return res.status(statusCode).json({
    status: 'error',
    message,
  });
}
