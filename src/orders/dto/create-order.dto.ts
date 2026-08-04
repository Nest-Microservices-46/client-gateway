import { IsArray, IsNumber, IsPositive, ValidateNested, ArrayMinSize } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";

export class OrderItemDto {
    @ApiProperty({ example: 1, description: 'Id del producto en products-ms' })
    @IsNumber()
    @IsPositive()
    productId: number;

    @ApiProperty({ example: 2, description: 'Cantidad' })
    @IsNumber()
    @IsPositive()
    quantity: number;

    @ApiProperty({
        example: 149.99,
        description:
            'Precio unitario. Es obligatorio: orders-ms igual revalida el precio real contra ' +
            'products-ms antes de guardar, pero el DTO lo exige.',
    })
    @IsNumber()
    @IsPositive()
    price: number;
}

export class CreateOrderDto {
    @ApiProperty({ type: [OrderItemDto], minItems: 1, description: 'Al menos un ítem' })
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => OrderItemDto)
    items: OrderItemDto[];
}
