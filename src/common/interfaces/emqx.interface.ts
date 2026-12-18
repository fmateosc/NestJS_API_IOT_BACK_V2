// src/common/interfaces/emqx.interface.ts

/**
 * @description Interfaz TIPADA para las Respuestas Paginadas del API Listar Baneados (Blacklist) en EMQX Broker Rest API.
 */
export interface IEmqxBannedResponseData {
  data: IEmqxBannedParams[];
  meta: {
    count: number;
    limit: number;
    page: number;
    hasnext: boolean;
  };
}

/**
 * @description Configuración de Parámetros CRUD de Baneos Banned hacia el broker EMQx.
 * Permite especificar si el castigo es por UUID (`clientid`) o por `username`,
 * junto con razones logueables y caducidad temporal UNIX.
 */
export interface IEmqxBannedParams {
  as:
    | 'clientid'
    | 'username'
    | 'peerhost'
    | 'clientid_re'
    | 'username_re'
    | 'peerhost_net';
  who: string;
  by?: string;
  reason?: string;
  at?: number | string;
  until?: number | string;
}

/**
 * @description Cliente MQTT conectado al clúster EMQX (GET /api/v5/clients).
 * Solo se tipan los campos consumidos por la vista; EMQX devuelve muchos más.
 */
export interface IEmqxClient {
  clientid: string;
  username: string;
  connected: boolean;
  connected_at?: string;
  disconnected_at?: string;
  ip_address?: string;
  port?: number;
  proto_name?: string;
  proto_ver?: number;
  keepalive?: number;
  subscriptions_cnt?: number;
  recv_msg?: number;
  send_msg?: number;
  node?: string;
  [key: string]: unknown;
}

/**
 * @description Respuesta paginada del API Listar Clientes de EMQX.
 */
export interface IEmqxClientsResponse {
  data: IEmqxClient[];
  meta: {
    count: number;
    limit: number;
    page: number;
    hasnext: boolean;
  };
}

/**
 * @description Información de salud de un nodo del clúster EMQX (GET /api/v5/nodes).
 */
export interface IEmqxNode {
  node: string;
  node_status?: string;
  version?: string;
  otp_release?: string;
  uptime?: number;
  memory_total?: number | string;
  memory_used?: number | string;
  load1?: string | number;
  load5?: string | number;
  load15?: string | number;
  connections?: number;
  live_connections?: number;
  max_fds?: number;
  process_available?: number;
  process_used?: number;
  [key: string]: unknown;
}

/**
 * @description Tasas actuales del monitor EMQX (GET /api/v5/monitor_current).
 */
export interface IEmqxMonitorCurrent {
  node?: string;
  received_msg_rate?: number;
  sent_msg_rate?: number;
  dropped_msg_rate?: number;
  connections?: number;
  live_connections?: number;
  topics?: number;
  subscriptions?: number;
  retained_msg_count?: number;
  [key: string]: unknown;
}

/**
 * @description Estadísticas agregadas del clúster/nodo EMQX (GET /api/v5/stats).
 */
export type IEmqxStatsMap = Record<string, number>;

/**
 * @description Contadores globales de tráfico y paquetes EMQX (GET /api/v5/metrics).
 */
export type IEmqxMetricsMap = Record<string, number>;
