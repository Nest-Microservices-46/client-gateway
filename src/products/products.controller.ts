import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { CreateProductDto } from 'src/common/dto/create-product.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { UpdateProductDto } from 'src/common/dto/update-product.dto';
import { NATS_SERVICE } from 'src/config/services';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) { }

  @Get()
  @ApiOperation({
    summary: 'Lista productos, paginado',
    description: 'Sólo devuelve los productos con `available: true`. NATS: `{ cmd: find_all_products }`.',
  })
  @ApiResponse({ status: 200, description: '`{ data, meta: { totalProducts, totalPages, currentPage, limit } }`' })
  findAllProducts(@Query() paginationDto: PaginationDto) {
    return this.client.send({ cmd: 'find_all_products' }, paginationDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Busca un producto por id',
    description: 'A diferencia del listado, este **no** filtra por `available`. NATS: `{ cmd: find_one_product }`.',
  })
  @ApiParam({ name: 'id', example: '1' })
  @ApiResponse({ status: 400, description: 'No existe. products-ms emite `statusCode` en vez de `status`, así que el filtro global lo devuelve como 400 y no como 404.' })
  async findOneProduct(@Param('id') id: string) {
    try {
      const product = await firstValueFrom(
        this.client.send({ cmd: 'find_one_product' }, { id })
      );
      return product;
    } catch (error) {
      throw new RpcException(error);
    }
  }

  @Post()
  @ApiOperation({ summary: 'Crea un producto', description: 'NATS: `{ cmd: create_product }`.' })
  createProduct(@Body() body: CreateProductDto) {
    return this.client.send({ cmd: 'create_product' }, body);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Borra un producto (borrado lógico)',
    description: 'No borra la fila: pone `available: false`, así las órdenes viejas siguen resolviendo el producto. NATS: `{ cmd: remove_product }`.',
  })
  @ApiParam({ name: 'id', example: '1' })
  removeProduct(@Param('id') id: string) {
    return this.client.send({ cmd: 'remove_product' }, { id });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualiza un producto', description: 'NATS: `{ cmd: update_product }`.' })
  @ApiParam({ name: 'id', example: 1 })
  async updateProduct(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateProductDto) {
    try {
      const product = await firstValueFrom(
        this.client.send({ cmd: 'update_product' }, { ...body, id })
      );
      return product;
    } catch (error) {
      throw new RpcException(error);
    }
  }
}
