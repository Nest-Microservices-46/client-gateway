import { Type } from "class-transformer";
import { IsNumber, IsOptional, Min, IsPositive } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class PaginationDto {
    @ApiPropertyOptional({ example: 1, minimum: 1, default: 1, description: 'Número de página, arranca en 1' })
    @IsOptional()
    @IsPositive()
    @Type(() => Number)
    page?: number = 1;

    @ApiPropertyOptional({ example: 10, minimum: 1, default: 10, description: 'Registros por página' })
    @IsOptional()
    @IsPositive()
    @Type(() => Number)
    limit?: number = 10;

}
