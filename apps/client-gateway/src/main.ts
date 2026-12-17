import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { RpcCustomExceptionFilter } from './common/exceptions/rpc-custom-exception.filter';
import { envs } from './config';

async function bootstrap() {
  const logger = new Logger('Client-Gateway');

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new RpcCustomExceptionFilter());

  const documentBuilder = new DocumentBuilder()
    .setTitle('API de Productos - Client Gateway')
    .setDescription(
      'API REST de la tienda de productos. Único punto de acceso HTTP a los microservicios. Los endpoints con candado requieren token JWT: obtenelo en `POST /api/auth/login` y cargalo en **Authorize**. Los endpoints públicos no tienen candado. El icono al final del título de un endpoint indica el rol exigido: 🔒 ADMIN (administrador) · 👤 CUSTOMER (cliente). Los endpoints sin icono no restringen por rol.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Token JWT obtenido en POST /api/auth/login. Ingresá solo el token, sin el prefijo "Bearer ".',
      },
      'bearer',
    )
    .addTag(
      'Autenticación',
      'Registro, inicio de sesión, configuración inicial y verificación de sesión.',
    )
    .addTag('Usuarios', 'Gestión de usuarios del sistema.')
    .addTag('Productos', 'Catálogo y gestión de productos.')
    .addTag('Pedidos', 'Creación, consulta y cambio de estado de pedidos.')
    .addTag('Pagos', 'Órdenes de pago en PayPal, webhooks y notificaciones.')
    .build();

  const document = SwaggerModule.createDocument(app, documentBuilder);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'API de Productos - Documentación',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true,
      displayRequestDuration: true,
    },
  });

  await app.listen(envs.port);
  logger.log(`🚀 Running on PORT: ${envs.port}`);
}
bootstrap();
