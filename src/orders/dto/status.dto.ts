import { IsEnum } from "class-validator";
import { OrderStatus } from "../enum/order.enum";
import { ApiProperty } from "@nestjs/swagger";

export class StatusDto {
    @ApiProperty({ enum: OrderStatus, example: OrderStatus.DELIVERED, description: 'Nuevo estado de la orden' })
    @IsEnum(OrderStatus, { message: 'Invalid status' })
    status: OrderStatus;
}
