import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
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

  await app.listen(envs.port);
  logger.log(`Gateway is running on: ${await app.getUrl()}`);
}
bootstrap();
