// Variables de entorno mínimas para ejecutar los tests unitarios sin .env ni
// infraestructura (NATS/PostgreSQL). Los tests no conectan a servicios reales.
process.env.NODE_ENV = process.env.NODE_ENV || 'test';

process.env.PORT = process.env.PORT || '3000';
process.env.NATS_SERVERS = process.env.NATS_SERVERS || 'nats://localhost:4222';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://test:test@localhost:5432/test_db?schema=public';

process.env.SESSION_TTL_DAYS = process.env.SESSION_TTL_DAYS || '7';
process.env.SESSION_MAX_DAYS = process.env.SESSION_MAX_DAYS || '30';
process.env.SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'session';
process.env.COOKIE_SECURE = process.env.COOKIE_SECURE || 'false';
process.env.SESSION_COOKIE_MAX_AGE_DAYS =
  process.env.SESSION_COOKIE_MAX_AGE_DAYS || '30';

process.env.BASE_URL = process.env.BASE_URL || 'http://localhost:3000/api';
process.env.FRONTEND_RETURN_URL =
  process.env.FRONTEND_RETURN_URL || 'http://localhost:3010/payment/success';
process.env.FRONTEND_CANCEL_URL =
  process.env.FRONTEND_CANCEL_URL || 'http://localhost:3010/payment/cancel';
process.env.PAYPAL_BASE_URL =
  process.env.PAYPAL_BASE_URL || 'https://api-m.sandbox.paypal.com';
process.env.PAYPAL_CLIENT_ID =
  process.env.PAYPAL_CLIENT_ID || 'test-paypal-client-id';
process.env.PAYPAL_SECRET = process.env.PAYPAL_SECRET || 'test-paypal-secret';

process.env.INTERNAL_API_KEY =
  process.env.INTERNAL_API_KEY || 'test-internal-api-key';
process.env.AWS_REGION = process.env.AWS_REGION || 'us-east-2';
process.env.AWS_S3_BUCKET_NAME =
  process.env.AWS_S3_BUCKET_NAME || 'test-bucket';
process.env.AWS_S3_PUBLIC_URL =
  process.env.AWS_S3_PUBLIC_URL ||
  'https://test-bucket.s3.us-east-2.amazonaws.com';
process.env.AWS_S3_PRESIGNED_EXPIRATION =
  process.env.AWS_S3_PRESIGNED_EXPIRATION || '15';
