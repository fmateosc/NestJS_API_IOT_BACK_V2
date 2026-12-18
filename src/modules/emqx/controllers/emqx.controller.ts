// src/modules/emqx/controllers/emqx.controller.ts

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import { Access } from '../../auth/decorators/access.decorator.js';
import type { IEmqxBannedParams } from '../../../common/interfaces/emqx.interface.js';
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

  @Access('ROOT')
  @Get('topics')
  public async getTopics() {
    return await this.emqxService.getTopics();
  }

  @Access('ROOT')
  @Get('bridges')
  public async getBridges() {
    return await this.emqxService.getBridges();
  }

  @Access('ROOT')
  @Get('clients/:clientId/subscriptions')
  public async getClientSubscriptions(@Param('clientId') clientId: string) {
    return await this.emqxService.getClientSubscriptions(clientId);
  }

  @Access('ROOT')
  @Delete('clients/:clientId')
  public async kickClient(@Param('clientId') clientId: string) {
    return await this.emqxService.kickClient(clientId);
  }

  @Access('ROOT')
  @Get('banned')
  public async getBanned() {
    return await this.emqxService.getBannedList();
  }

  @Access('ROOT')
  @Post('banned')
  public async addBanned(@Body() body: IEmqxBannedParams) {
    return await this.emqxService.addBanned(body);
  }

  @Access('ROOT')
  @Delete('banned/:as/:who')
  public async removeBanned(
    @Param('as') as: IEmqxBannedParams['as'],
    @Param('who') who: string,
  ) {
    return await this.emqxService.removeBanned(as, who);
  }
}
