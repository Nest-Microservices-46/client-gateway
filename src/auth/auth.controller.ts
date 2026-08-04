import { Body, Controller, Get, Inject, Post, UseGuards } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config/services';
import { LoginUserDto, RegisterUserDto } from './dto';
import { AuthGuard } from './guard/auth.guard';
import { Token, User } from './decorators';
// `import type`: con isolatedModules + emitDecoratorMetadata, un tipo usado en una
// firma decorada tiene que importarse así (TS1272).
import type { CurrentUser } from './interfaces/current-user.interface';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) { }

  @Post('register')
  @ApiOperation({
    summary: 'Registra un usuario',
    description: 'La contraseña se hashea con bcrypt en auth-ms y nunca vuelve en la respuesta. NATS: `auth.register.user`.',
  })
  @ApiResponse({ status: 201, description: 'Devuelve `{ user, token }`. Copiá el token al botón **Authorize**.' })
  @ApiResponse({ status: 400, description: 'El email ya existe, o la contraseña no pasa `@IsStrongPassword()`.' })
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
  @ApiOperation({ summary: 'Inicia sesión', description: 'NATS: `auth.login.user`.' })
  @ApiResponse({ status: 201, description: 'Devuelve `{ user, token }`.' })
  @ApiResponse({ status: 400, description: '`Invalid credentials` — mismo mensaje si el email no existe o si la contraseña no coincide.' })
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Revalida el token y lo renueva',
    description:
      'El único endpoint protegido por `AuthGuard`. El token que devuelve es **nuevo**, recién ' +
      'firmado, así que una sesión activa se renueva sola en vez de vencer a mitad de uso. ' +
      'El gateway no conoce JWT_SECRET: delega la verificación en auth-ms por NATS (`auth.verify.user`).',
  })
  @ApiResponse({ status: 200, description: 'Devuelve `{ user, token }` con el token renovado.' })
  @ApiResponse({ status: 401, description: 'Sin header, sin prefijo `Bearer`, token inválido o vencido.' })
  verifyToken(@User() user: CurrentUser, @Token() token: string) {
    return { user, token };
  }
}
