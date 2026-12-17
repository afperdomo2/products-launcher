import 'dotenv/config';
import * as joi from 'joi';

interface EnvVars {
  PORT: number;
  NATS_SERVERS: string[];
  DATABASE_URL: string;
  SESSION_TTL_DAYS: number;
  SESSION_MAX_DAYS: number;
  AWS_REGION: string;
  AWS_S3_BUCKET_NAME: string;
  AWS_S3_PUBLIC_URL: string;
  AWS_S3_PRESIGNED_EXPIRATION: number;
}

const envsSchema = joi
  .object({
    PORT: joi.number().required(),
    NATS_SERVERS: joi.array().items(joi.string()).required(),
    DATABASE_URL: joi.string().required(),
    SESSION_TTL_DAYS: joi.number().integer().min(1).default(7),
    SESSION_MAX_DAYS: joi.number().integer().min(1).default(30),
    AWS_REGION: joi.string().required(),
    AWS_S3_BUCKET_NAME: joi.string().min(1).required(),
    AWS_S3_PUBLIC_URL: joi
      .string()
      .uri({ scheme: ['http', 'https'] })
      .required(),
    AWS_S3_PRESIGNED_EXPIRATION: joi
      .number()
      .integer()
      .min(1)
      .max(1440)
      .default(15),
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
  databaseUrl: envVars.DATABASE_URL,
  sessionTtlDays: envVars.SESSION_TTL_DAYS,
  sessionMaxDays: envVars.SESSION_MAX_DAYS,
  awsRegion: envVars.AWS_REGION,
  awsS3BucketName: envVars.AWS_S3_BUCKET_NAME,
  awsS3PublicUrl: envVars.AWS_S3_PUBLIC_URL.replace(/\/+$/, ''),
  awsS3PresignedExpirationMinutes: envVars.AWS_S3_PRESIGNED_EXPIRATION,
};
