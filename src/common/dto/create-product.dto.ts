import { Type } from "class-transformer";
import { IsNumber, IsString, Min } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateProductDto {
    @ApiProperty({ example: 'Teclado mecánico', description: 'Nombre del producto' })
    @IsString()
    public name: string;

    @ApiProperty({ example: 149.99, minimum: 0, description: 'Precio en unidades, hasta 4 decimales' })
    @IsNumber({ maxDecimalPlaces: 4 })
    @Min(0)
    @Type(() => Number)
    public price: number;
}
