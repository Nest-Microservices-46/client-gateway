import { PaginationDto } from "src/common/dto/pagination.dto";
import { IsEnum, IsOptional } from "class-validator";
import { OrderStatus } from "../enum/order.enum";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class OrderPaginationDto extends PaginationDto {

    @ApiPropertyOptional({
        enum: OrderStatus,
        example: OrderStatus.PENDING,
        description: 'Filtra por estado. Si se omite, devuelve todas.',
    })
    @IsOptional()
    @IsEnum(OrderStatus, { message: 'Invalid status' })
    status: OrderStatus;
}
