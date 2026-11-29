import { Server, Socket } from 'socket.io';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { CORS } from '../../../config/cors.js';
import { Logger } from '@nestjs/common';
import { WebsocketsService } from './websockets.service.js';

/**
 * @description Pasarela de Enchufe WebSocket (Socket.io). Intercepta conexiones en tiempo real de los Clientes
 * para establecer una tubería bi-direccional de Control y Telemetría.
 */
@WebSocketGateway({ cors: CORS })
export class WebsocketsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private logger = new Logger(WebsocketsGateway.name);

  @WebSocketServer() wss: Server;

  constructor(private readonly websocketsService: WebsocketsService) {}

  /**
   * @description Gancho OnConnect. Se dispara cuando llega una solicitud de hand-shake WS.
   * Analiza el header JWT. Desconecta pasivamente si carece de Auth válido (Drop Drop Connection).
   * @param {Socket} client - Representación del cliente Socket.IO conectado.
   */
  async handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);

    // Socket.io standard auth payload o headers extra
    const token =
      client.handshake.auth?.token ||
      client.handshake.headers?.authorization ||
      client.handshake.headers?.authentication;

    try {
      const auth = await this.websocketsService.validateJWT(token);
      if (!auth.status) {
        this.logger.error('Usuario no autorizado');

        client.disconnect();

        return;
      }

      if (!auth.user) {
        this.logger.error('Userio no encontrado');

        client.disconnect();

        return;
      }

      this.websocketsService.registerClient(client, auth.user);
    } catch (error) {
      this.logger.error(error);

      client.disconnect();

      return;
    }
  }

  /**
   * @description Gancho OnDisconnect. Limpia las estructuras en memoria cuando se finaliza una sesión WebSocket,
   * apagando el evento desde el Service.
   * @param {Socket} client - Puntero de caída.
   */
  handleDisconnect(client: Socket) {
    this.logger.debug(`Client disconnected: ${client.id}`);

    this.websocketsService.removeClient(client.id);
  }

  /**
   * @description Emisor Broadcaster central. Reparte un JSON estructurado de Telemetría a todos
   * los clientes Web/Móvil suscritos escuchando sobre la cañería `'message'`.
   * @param {any} message - Paquete JSON.
   */
  public async sendMessageWs(message: any) {
    this.wss.emit('message', message);
  }

  /**
   * @description Interceptor @SubscribeMessage (Listener). Escucha disparos entrantes vía Socket desde el Front
   * rotulados como `client_message` (Típicamente comandos manuales).
   * @param {Socket} client - Origen emisor.
   * @param {any} payload - Contenido DTO (Típicamente un MQTT Publish payload).
   */
  @SubscribeMessage('client_message')
  public async handleClientMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: any,
  ) {
    this.logger.log(`Mensaje recibido desde el cliente: ${client.id}`);
    
    // Se envía al servicio para ser procesado usando la lógica de negocio centralizada
    await this.websocketsService.processClientMessage(client, payload);

    // Return opcional para emitir un Acknowledgment (Acuse de recibo) hacia el frontend
    // return { status: 'success', receivedAt: new Date() };
  }
}
