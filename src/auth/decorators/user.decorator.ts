import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import { CurrentUser } from '../interfaces/current-user.interface';

export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): CurrentUser => {
    const request = ctx.switchToHttp().getRequest();
    // Si no hay user es que el AuthGuard no corrió sobre esta ruta: es un error de
    // programación, no un usuario anónimo. Devolver undefined lo escondería.
    if (!request.user) {
      throw new InternalServerErrorException(
        'User not found in request (AuthGuard missing?)',
      );
    }
    return request.user;
  },
);
