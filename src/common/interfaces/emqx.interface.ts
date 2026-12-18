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
