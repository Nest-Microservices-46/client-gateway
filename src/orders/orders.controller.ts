import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseUUIDPipe } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { Inject } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NATS_SERVICE } from 'src/config/services';
import { firstValueFrom } from 'rxjs';
import { OrderPaginationDto } from './dto/order-pagination.dto';
import { StatusDto } from './dto/status.dto';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) { }


  @Post()
  @ApiOperation({
    summary: 'Crea una orden y su sesión de pago',
    description:
      'Dispara tres saltos: orders-ms valida los productos contra products-ms, guarda la orden, ' +
      'y le pide a payments-ms la sesión de pago. **No existe un endpoint /payments** — la sesión ' +
      'se obtiene sólo por acá. NATS: `createOrder`.',
  })
  @ApiResponse({
    status: 201,
    description: 'Devuelve **las dos cosas**: `{ order, paymentSession }`. La URL de pago está en `paymentSession.url`.',
  })
  create(@Body() createOrderDto: CreateOrderDto) {
    return this.client.send('createOrder', createOrderDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Lista órdenes, paginado y con filtro por estado',
    description: 'NATS: `findAllOrders`.',
  })
  findAll(@Query() orderPaginationDto: OrderPaginationDto) {
    return this.client.send('findAllOrders', orderPaginationDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Busca una orden por id',
    description:
      'Devuelve la orden con sus `orderItems` hidratados con el nombre de cada producto, ' +
      'que orders-ms le pide a products-ms. NATS: `findOneOrder`.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la orden', example: '117e82c6-93b0-4839-bbac-e3fd13abcb4c' })
  async findOne(@Param('id') id: string) {
    try {
      const order = await firstValueFrom(this.client.send('findOneOrder', { id }));
      return order;
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Cambia el estado de una orden',
    description:
      'El estado `PAID` normalmente no se setea acá: lo pone orders-ms solo, al recibir el evento ' +
      '`payment.succeeded` del webhook. NATS: `changeOrderStatus`.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la orden', example: '117e82c6-93b0-4839-bbac-e3fd13abcb4c' })
  @ApiResponse({ status: 400, description: 'El id no es un UUID válido, o el estado no está en el enum.' })
  changeOrderStatus(@Param('id', ParseUUIDPipe) id: string, @Body() statusDto: StatusDto) {
    try {
      const order = firstValueFrom(this.client.send('changeOrderStatus', { id, ...statusDto }));
      return order;
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
