// src/modules/emqx/controllers/emqx.controller.ts

import { Controller, Get, UseGuards } from '@nestjs/common';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import { Access } from '../../auth/decorators/access.decorator.js';
import {
  EmqxService,
  GetEmqxBrokerMetricsResponse,
  GetEmqxClientsResponse,
} from '../services/emqx.service.js';

@Controller('emqx')
@UseGuards(AuthGuard, AccessLevelGuard)
export class EmqxController {
  constructor(private readonly emqxService: EmqxService) {}

  /**
   * @description Endpoint GET protegido (solo ROOT) que lista los clientes
   * MQTT conectados en tiempo real al broker EMQX del VPS.
   * Consumido por la vista "Clientes EMQX" del frontend (auto-refresh 60s).
   * @returns {Promise<GetEmqxClientsResponse>} status, message, clients, meta.
   */
  @Access('ROOT')
  @Get('clients')
  public async getClients(): Promise<GetEmqxClientsResponse> {
    return await this.emqxService.getClients();
  }

  /**
   * @description Endpoint GET protegido (solo ROOT) que devuelve métricas
   * globales, tasas en tiempo real y salud del nodo del broker EMQX.
   * @returns {Promise<GetEmqxBrokerMetricsResponse>}
   */
  @Access('ROOT')
  @Get('metrics')
  public async getMetrics(): Promise<GetEmqxBrokerMetricsResponse> {
    return await this.emqxService.getBrokerMetrics();
  }
}
