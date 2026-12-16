import dotenv from 'dotenv';
import { NODE_ENVIRONMENTS } from '../constants/index.js';

dotenv.config({ quiet: true });

const REQUIRED_ENV_KEYS = Object.freeze(['PORT', 'MONGODB_URI', 'NODE_ENV']);
const VALID_ENVIRONMENTS = Object.values(NODE_ENVIRONMENTS);

export function buildEnvConfig(sourceEnv) {
  const missingKeys = REQUIRED_ENV_KEYS.filter((key) => {
    const value = sourceEnv[key];
    return value === undefined || String(value).trim() === '';
  });

  if (missingKeys.length > 0) {
    throw new Error(
      `[ConfigError] Faltan variables de entorno críticas para iniciar ShipNow: ${missingKeys.join(', ')}. ` +
        'Configura el archivo .env basándote en .env.example.'
    );
  }

  const parsedPort = Number(sourceEnv.PORT);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
    throw new Error(
      `[ConfigError] La variable PORT debe ser un entero válido entre 1 y 65535 (recibido: "${sourceEnv.PORT}").`
    );
  }

  const mongoUri = String(sourceEnv.MONGODB_URI).trim();
  if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    throw new Error(
      '[ConfigError] La variable MONGODB_URI debe comenzar con "mongodb://" o "mongodb+srv://".'
    );
  }

  const nodeEnv = String(sourceEnv.NODE_ENV).trim();
  if (!VALID_ENVIRONMENTS.includes(nodeEnv)) {
    throw new Error(
      `[ConfigError] La variable NODE_ENV debe ser uno de [${VALID_ENVIRONMENTS.join(', ')}] (recibido: "${nodeEnv}").`
    );
  }

  return Object.freeze({
    port: parsedPort,
    mongodbUri: mongoUri,
    nodeEnv,
  });
}

export const envConfig = buildEnvConfig(process.env);
export default envConfig;
