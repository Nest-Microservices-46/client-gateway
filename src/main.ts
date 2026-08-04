import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { envs } from './config/envs';
import { ExceptionFilter } from './common/exceptions/rpc-exception.filter';

async function bootstrap() {
  const logger = new Logger('Main');
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true
  }));


  // Aplica de forma global nuestro filtro de excepciones personalizado (ExceptionFilter).
  // Esto permite interceptar los errores (por ejemplo, RpcExceptions emitidas por los microservicios)
  // y reformatearlos o manejarlos antes de enviar la respuesta HTTP final al cliente.
  app.useGlobalFilters(new ExceptionFilter());

  // Swagger vive sólo acá: el gateway es el único servicio con HTTP público. Los
  // microservicios hablan NATS y no tienen rutas que documentar.
  const config = new DocumentBuilder()
    .setTitle('ProductLauncher API')
    .setDescription(
      'API Gateway de la arquitectura de microservicios. Es el único punto de ' +
      'entrada público: cada endpoint reenvía el payload por NATS al microservicio ' +
      'que corresponda y devuelve su respuesta.',
    )
    .setVersion('1.0')
    // El guard lee el header `Authorization: Bearer <token>`. El token sale de
    // /auth/login o /auth/register.
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  // `useGlobalPrefix` para que las rutas de la doc muestren el /api real y el
  // "Try it out" pegue a la URL correcta.
  SwaggerModule.setup('docs', app, document, { useGlobalPrefix: true });

  await app.listen(envs.port);
  logger.log(`Gateway is running on: ${await app.getUrl()}`);
  logger.log(`Swagger docs: ${await app.getUrl()}/api/docs`);
}
bootstrap();
