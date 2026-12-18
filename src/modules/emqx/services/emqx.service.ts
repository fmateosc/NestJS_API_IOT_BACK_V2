// src/modules/emqx/services/emqx.service.ts

import { Injectable } from '@nestjs/common';
import { EmqxApiService } from '../../providers/http/emqx-api.service.js';
import type { IEmqxClient } from '../../../common/interfaces/emqx.interface.js';

/**
 * @description Envoltura de respuesta del endpoint GET /emqx/clients.
 */
export interface GetEmqxClientsResponse {
  status: boolean;
  message: string;
  clients: IEmqxClient[];
  meta: {
    count: number;
    limit: number;
    page: number;
    hasnext: boolean;
  } | null;
}

/**
 * @description Servicio de consultas de solo-lectura contra el broker EMQX.
 * Delega en `EmqxApiService` (provider global) que ya gestiona las
 * credenciales API Key/Secret desde `general_settings` en caliente.
 */
@Injectable()
export class EmqxService {
  constructor(private readonly emqxApiService: EmqxApiService) {}

  /**
   * @description Devuelve los clientes MQTT actualmente conectados al clúster.
   * @returns {Promise<GetEmqxClientsResponse>} Envelope estándar de la API.
   */
  public async getClients(): Promise<GetEmqxClientsResponse> {
    const response = await this.emqxApiService.emqxApiGetClients();

    return {
      status: true,
      message: 'Clients found',
      clients: response.data ?? [],
      meta: response.meta ?? null,
    };
  }
}
