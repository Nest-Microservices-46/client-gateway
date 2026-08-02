import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config/services';
import { LoginUserDto, RegisterUserDto } from './dto';
import { AuthGuard } from './guard/auth.guard';
import { Token, User } from './decorators';
// `import type`: con isolatedModules + emitDecoratorMetadata, un tipo usado en una
// firma decorada tiene que importarse así (TS1272).
import type { CurrentUser } from './interfaces/current-user.interface';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) { }

  @Post('register')
  async registerUser(@Body() registerUserDto: RegisterUserDto) {
    try {
      return await firstValueFrom(
        this.client.send('auth.register.user', registerUserDto)
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post('login')
  async loginUser(@Body() loginUserDto: LoginUserDto) {
    try {
      return await firstValueFrom(
        this.client.send('auth.login.user', loginUserDto)
      );
    } catch (error) {
      throw new RpcException(error);
    }
  }

  // El guard ya mandó 'auth.verify.user' y dejó user + token nuevo en el request:
  // volver a mandarlo acá sería verificar dos veces y descartar el token del guard.
  @UseGuards(AuthGuard)
  @Get('verify')
  verifyToken(@User() user: CurrentUser, @Token() token: string) {
    return { user, token };
  }
}
