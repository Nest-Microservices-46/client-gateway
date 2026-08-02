import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';

export const Token = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    // Mismo criterio que @User(): sin AuthGuard no hay token que leer, y eso es un
    // bug de wiring, no una request sin credenciales.
    if (!request.token) {
      throw new InternalServerErrorException(
        'Token not found in request (AuthGuard missing?)',
      );
    }
    return request.token;
  },
);
