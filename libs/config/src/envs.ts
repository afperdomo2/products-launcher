import 'dotenv/config';
import * as joi from 'joi';

/**
 * Base env vars present in every service.
 * Each app extends this with its own schema.
 */
interface BaseEnvVars {
  PORT: number;
  NATS_SERVERS: string[];
}

const baseSchema = joi
  .object({
    PORT: joi.number().required(),
    NATS_SERVERS: joi.array().items(joi.string()).required(),
  })
  .unknown(true);

const { error, value } = baseSchema.validate({
  ...process.env,
  NATS_SERVERS: process.env.NATS_SERVERS?.split(','),
});

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const envVars: BaseEnvVars = value;

/**
 * Base envs available to all services and libs (e.g. NatsModule).
 * Apps should import their own envs from their local config/envs.config.ts
 * for service-specific variables.
 */
export const envs = {
  port: envVars.PORT,
  natsServers: envVars.NATS_SERVERS,
};
