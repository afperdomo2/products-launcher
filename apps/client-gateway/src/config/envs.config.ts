import 'dotenv/config';
import * as joi from 'joi';

interface EnvVars {
  PORT: number;
  NATS_SERVERS: string[];
  SESSION_COOKIE_NAME: string;
  COOKIE_SECURE: boolean;
  SESSION_COOKIE_MAX_AGE_DAYS: number;
  INTERNAL_API_KEY: string;
}

const envsSchema = joi
  .object({
    PORT: joi.number().required(),
    NATS_SERVERS: joi.array().items(joi.string()).required(),
    SESSION_COOKIE_NAME: joi.string().default('session'),
    COOKIE_SECURE: joi.boolean().default(process.env.NODE_ENV === 'production'),
    SESSION_COOKIE_MAX_AGE_DAYS: joi.number().integer().min(1).default(30),
    INTERNAL_API_KEY: joi.string().min(1).required(),
  })
  .unknown(true);

const { error, value } = envsSchema.validate({
  ...process.env,
  NATS_SERVERS: process.env.NATS_SERVERS?.split(','),
});

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const envVars: EnvVars = value;

export const envs = {
  port: envVars.PORT,
  natsServers: envVars.NATS_SERVERS,
  sessionCookieName: envVars.SESSION_COOKIE_NAME,
  cookieSecure: envVars.COOKIE_SECURE,
  sessionCookieMaxAgeMs:
    envVars.SESSION_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
  internalApiKey: envVars.INTERNAL_API_KEY,
};
