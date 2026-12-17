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
      'API REST de la tienda de productos. Único punto de acceso HTTP a los microservicios. Los endpoints protegidos usan una sesión por cookie HttpOnly: iniciá sesión con `POST /api/auth/login` desde este mismo Swagger (o desde la app) y el navegador enviará la cookie automáticamente. Los endpoints públicos no requieren sesión. El icono al final del título de un endpoint indica el rol exigido: 🔒 ADMIN (administrador) · 👤 CUSTOMER (cliente). Los endpoints sin icono no restringen por rol.',
    )
    .setVersion('1.0')
    .addCookieAuth(envs.sessionCookieName)
    .addTag(
      'Autenticación',
      'Registro, inicio de sesión, configuración inicial y verificación de sesión.',
    )
    .addTag('Usuarios', 'Gestión de usuarios del sistema.')
    .addTag(
      'Imágenes (interno)',
      'Callback interno de Lambda para avatares. Requiere el header X-Internal-Api-Key.',
    )
    .addTag('Productos', 'Catálogo y gestión de productos.')
    .addTag('Pedidos', 'Creación, consulta y cambio de estado de pedidos.')
    .addTag('Pagos', 'Órdenes de pago en PayPal, webhooks y notificaciones.')
    .build();

  const document = SwaggerModule.createDocument(app, documentBuilder);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'API de Productos - Documentación',
    swaggerOptions: {
      docExpansion: 'list',
      filter: true,
      displayRequestDuration: true,
      requestInterceptor: (request: any) => {
        const methods = ['get', 'head', 'options'];
        const method =
          request.method?.toLowerCase?.() ??
          request.method?.toString?.().toLowerCase?.() ??
          'get';
        if (methods.includes(method)) return request;

        const cookie = (globalThis as any).document.cookie
          .split('; ')
          .find((row: string) => row.startsWith('csrf_token='));
        const token = cookie
          ? decodeURIComponent(cookie.split('=').slice(1).join('='))
          : '';
        if (token) {
          request.headers = {
            ...(request.headers ?? {}),
            'x-csrf-token': token,
          };
        }
        return request;
      },
    },
  });

  await app.listen(envs.port);
  logger.log(`🚀 Running on PORT: ${envs.port}`);
}
bootstrap();
