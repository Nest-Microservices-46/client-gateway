import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { Request } from 'express';
import { NATS_SERVICE } from 'src/config/services';
import { CurrentUser } from '../interfaces/current-user.interface';

@Injectable()
export class AuthGuard implements CanActivate {
  // El gateway no firma ni verifica JWT: no conoce JWT_SECRET. Delega en auth-ms
  // sobre el mismo cliente NATS compartido que usan los controllers.
  constructor(@Inject(NATS_SERVICE) private readonly client: ClientProxy) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException();
    }

    try {
      // auth-ms devuelve el token recién firmado, no el que mandamos: así una
      // sesión activa se renueva en vez de vencer a mitad de uso.
      const { user, token: newToken } = await firstValueFrom(
        this.client.send<{ user: CurrentUser; token: string }>(
          'auth.verify.user',
          token,
        ),
      );
      request['user'] = user;
      request['token'] = newToken;
    } catch {
      // Del lado del gateway va UnauthorizedException; el RpcException 401 lo
      // tira auth-ms y lo traduce el filtro global.
      throw new UnauthorizedException();
    }
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
