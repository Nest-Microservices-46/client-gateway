import { IsEmail, IsString, IsStrongPassword } from "class-validator";

// Duplicado a propósito con auth-ms/src/auth/dto/register-user.dto.ts: ambos lados
// corren ValidationPipe con forbidNonWhitelisted, así que un campo que exista sólo
// acá se rechaza del otro lado en vez de ignorarse.
export class RegisterUserDto {
    @IsString()
    name: string;

    @IsString()
    @IsEmail()
    email: string;

    @IsString()
    @IsStrongPassword()
    password: string;
}
