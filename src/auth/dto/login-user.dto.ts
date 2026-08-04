import { IsEmail, IsString, IsStrongPassword } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class LoginUserDto {
    @ApiProperty({ example: 'test@test.com' })
    @IsString()
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'Abc123456!' })
    @IsString()
    @IsStrongPassword()
    password: string;
}
