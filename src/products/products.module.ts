import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { PRODUCTS_SERVICE } from 'src/config/services';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { envs } from 'src/config/envs';

@Module({
  controllers: [ProductsController],
  providers: [],
  imports: [
    // ClientsModule.register se utiliza para configurar uno o más clientes de microservicios.
    // Esto permite que el gateway se comunique con el microservicio subyacente.
    ClientsModule.register([
      {
        // 'name' es el token de inyección. Se usará con @Inject(PRODUCTS_SERVICE)
        // para obtener la instancia de este cliente en donde se lo necesite.
        name: PRODUCTS_SERVICE,
        // 'transport' define el protocolo de comunicación (en este caso TCP).
        transport: Transport.TCP,
        // 'options' contiene la configuración de conexión específica,
        // indicando dónde está alojado y en qué puerto escucha el microservicio destino.
        options: {
          host: envs.productsMicroservicesHost,
          port: envs.productsMicroservicesPort,
        }
      }
    ])
  ]
})
export class ProductsModule { }
