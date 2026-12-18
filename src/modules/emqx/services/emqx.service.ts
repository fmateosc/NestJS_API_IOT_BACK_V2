// src/modules/emqx/services/emqx.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { EmqxApiService } from '../../providers/http/emqx-api.service.js';
import type {
  IEmqxClient,
  IEmqxMetricsMap,
  IEmqxMonitorCurrent,
  IEmqxNode,
  IEmqxStatsMap,
} from '../../../common/interfaces/emqx.interface.js';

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
 * @description Envoltura de respuesta del endpoint GET /emqx/metrics.
 */
export interface GetEmqxBrokerMetricsResponse {
  status: boolean;
  message: string;
  collectedAt: string;
  nodes: IEmqxNode[];
  monitor: IEmqxMonitorCurrent | null;
  stats: IEmqxStatsMap;
  metrics: IEmqxMetricsMap;
}

/**
 * @description Normaliza respuestas de EMQX v5 que pueden venir como objeto o array por nodo.
 */
function pickFirstOrMerge<T extends Record<string, any>>(
  value: T | T[] | undefined,
): T | null {
  if (!value) return null;
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

/**
 * @description Servicio de consultas de solo-lectura contra el broker EMQX.
 * Delega en `EmqxApiService` (provider global) que ya gestiona las
 * credenciales API Key/Secret desde `general_settings` en caliente.
 */
@Injectable()
export class EmqxService {
  private readonly logger = new Logger(EmqxService.name);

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

  /**
   * @description Devuelve métricas globales, tasas en tiempo real y salud del nodo EMQX.
   * Usa `Promise.allSettled` para que un fallo parcial en algún endpoint de EMQX
   * no impida devolver el resto de métricas disponibles.
   */
  public async getBrokerMetrics(): Promise<GetEmqxBrokerMetricsResponse> {
    const [nodesRes, monitorRes, statsRes, metricsRes] = await Promise.allSettled([
      this.emqxApiService.emqxApiGetNodes(),
      this.emqxApiService.emqxApiGetMonitorCurrent(),
      this.emqxApiService.emqxApiGetStats(),
      this.emqxApiService.emqxApiGetMetrics(),
    ]);

    const logIfRejected = (name: string, res: PromiseSettledResult<unknown>) => {
      if (res.status === 'rejected') {
        this.logger.warn(`EMQX ${name} query failed: ${String(res.reason)}`);
      }
    };

    logIfRejected('nodes', nodesRes);
    logIfRejected('monitor_current', monitorRes);
    logIfRejected('stats', statsRes);
    logIfRejected('metrics', metricsRes);

    // Si todos fallan, propagamos el primer error para que el frontend muestre el fallo real
    if (
      nodesRes.status === 'rejected' &&
      monitorRes.status === 'rejected' &&
      statsRes.status === 'rejected' &&
      metricsRes.status === 'rejected'
    ) {
      throw nodesRes.reason;
    }

    const nodes = nodesRes.status === 'fulfilled' ? nodesRes.value ?? [] : [];
    const monitor =
      monitorRes.status === 'fulfilled'
        ? pickFirstOrMerge(monitorRes.value)
        : null;
    const stats =
      statsRes.status === 'fulfilled'
        ? pickFirstOrMerge(statsRes.value) ?? {}
        : {};
    const metrics =
      metricsRes.status === 'fulfilled'
        ? pickFirstOrMerge(metricsRes.value) ?? {}
        : {};

    return {
      status: true,
      message: 'EMQX broker metrics retrieved',
      collectedAt: new Date().toISOString(),
      nodes,
      monitor,
      stats,
      metrics,
    };
  }
}
