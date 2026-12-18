// src/modules/emqx/emqx.module.ts

import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { EmqxService } from './services/emqx.service.js';
import { EmqxController } from './controllers/emqx.controller.js';

/**
 * @description Módulo de consultas al broker EMQX vía su API HTTP.
 * `UsersModule` es obligatorio: `AuthGuard` inyecta `UsersService` y solo
 * `UsersModule` lo exporta. `EmqxApiService` llega por el provider global
 * `HttpProviderModule` (@Global), no hace falta importarlo aquí.
 */
@Module({
  imports: [UsersModule],
  providers: [EmqxService],
  controllers: [EmqxController],
  exports: [EmqxService],
})
export class EmqxModule {}
