import { connectDatabase, disconnectDatabase, envConfig } from './config/index.js';
import { app } from './app.js';

async function bootstrap() {
  try {
    await connectDatabase();

    const server = app.listen(envConfig.port, () => {
      console.info(
        `[ShipNow] Servidor iniciado en puerto ${envConfig.port} (entorno: ${envConfig.nodeEnv})`
      );
    });

    const shutdown = async (signal) => {
      console.info(`[ShipNow] Señal ${signal} recibida. Cerrando servidor...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[ShipNow] Error fatal al iniciar la aplicación:', error.message);
    process.exit(1);
  }
}

bootstrap();
