import { IsEmail, IsString, IsStrongPassword } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

// Duplicado a propósito con auth-ms/src/auth/dto/register-user.dto.ts: ambos lados
// corren ValidationPipe con forbidNonWhitelisted, así que un campo que exista sólo
// acá se rechaza del otro lado en vez de ignorarse.
export class RegisterUserDto {
    @ApiProperty({ example: 'Jere' })
    @IsString()
    name: string;

    @ApiProperty({ example: 'test@test.com' })
    @IsString()
    @IsEmail()
    email: string;

    @ApiProperty({
        example: 'Abc123456!',
        description:
            '@IsStrongPassword: mínimo 8 caracteres, con minúscula, mayúscula, número y símbolo. ' +
            'Se rechaza acá, antes de llegar a NATS.',
    })
    @IsString()
    @IsStrongPassword()
    password: string;
}
