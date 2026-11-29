// src/modules/providers/websockets/websockets.service.ts

import { forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';
import { UsersEntity } from '../../users/entities/users.entity.js';
import type { WrapperType } from '../../../common/types/wrapper.type.js';
import { UsersService } from '../../users/services/users.service.js';
import { MqttService } from '../mqtt/mqtt.service.js';
import { IUseToken } from '../../auth/intefaces/auth.interface.js';
import { useToken } from '../../../util/use.token.js';

interface ConnectedClient {
  [id: string]: {
    socket: Socket;
    user: UsersEntity;
  };
}

/**
 * @description Responsable Lógico del Gateway de WebSockets.
 * Mantiene un State Local Memory de sockets interconectados (Live Clients Array).
 */
@Injectable()
export class WebsocketsService {
  private logger = new Logger(WebsocketsService.name);

  constructor(
    @Inject(forwardRef(() => UsersService))
    private readonly userService: UsersService,
    @Inject(forwardRef(() => MqttService))
    private readonly mqttService: WrapperType<MqttService>,
  ) {}

  private connectedClients: ConnectedClient = {};

  /**
   * @description Inscribe un nuevo par `(Socket, Entidad_BD)` en el mapa en memoria de conexiones autorizadas.
   * Si el usuario poseía un WebSocket vivo previo, se expulsa al antiguo (`checkUserConnection`).
   * @param {Socket} client - Puntero de Socket.IO.
   * @param {UsersEntity} user - Snapshot pre-cacheado de la fila UUID BD.
   */
  registerClient(client: Socket, user: UsersEntity) {
    this.checkUserConnection(user);

    this.connectedClients[client.id] = {
      socket: client,
      user: user,
    };
  }

  /**
   * @description Middleware interceptador que delega Peticiones Manuales del Frontend originadas en un canal WS
   * y las transforma en una publicacion MQTT (Transmutación Web -> MQTT) sin utilizar Endpoints REST convencionales.
   * @param {Socket} client - Emisor original de la señal.
   * @param {any} payload - DTO in-line conteniendo `{ topic, payload }`.
   */
  async processClientMessage(client: Socket, payload: any) {
    const clientData = this.connectedClients[client.id];

    if (!clientData) {
      this.logger.warn(
        `Se intentó procesar un mensaje de un socket no registrado: ${client.id}`,
      );
      return;
    }

    const user = clientData.user;
    this.logger.log(
      `Procesando payload WS del usuario '${user.username}':`,
      payload,
    );

    try {
      // Se asume que payload trae la estructura { topic: string, payload: any }
      if (payload && payload.topic && payload.payload) {
        const mqttClient = this.mqttService.getMqttClientById('emqx'); // Emqx es el cliente core global

        if (mqttClient) {
          await this.mqttService.doPublish(
            mqttClient,
            payload.topic,
            0, // qos
            JSON.stringify(payload.payload),
          );
        } else {
          this.logger.error(
            'No se encontró el cliente MQTT para publicar el mensaje.',
          );
        }
      } else {
        this.logger.warn('Formato de payload entrante por WS inválido.');
      }
    } catch (error) {
      this.logger.error(
        'Error al publicar mensaje hacia MQTT vía WebSockets:',
        error,
      );
    }
  }

  /**
   * @description Recolector de basura (GC). Destroza el puntero Socket huérfano para evitar Memory Leaks.
   * @param {string} clientId - Id de Socket.IO desconectado.
   */
  removeClient(clientId: string) {
    delete this.connectedClients[clientId];
  }

  /**
   * @description Previene de forma preventiva multi-logovers de Clientes, garantizando
   * single-instance WebSocket por ID de User de BD (One User -> One Mobile Socket).
   * @param {UsersEntity} user - Data del Target User a evaluar.
   */
  private checkUserConnection(user: UsersEntity) {
    for (const clientId of Object.keys(this.connectedClients)) {
      const connectedClient = this.connectedClients[clientId];

      if (connectedClient.user.id === user.id) {
        connectedClient.socket.disconnect();
        break;
      }
    }
  }

  /**
   * @description Autenticador WS a REST. Transmuta un header JWT bearer en una validación pura BD de existencia.
   * Maneja firmas, expiraciones, falsificaciones e ID inexistente.
   * @param {string} token - Raw JWT Hash.
   * @returns {Promise<{ status: boolean, user: UsersEntity | null }>} - Status flag para cerrar y abortar o autorizar.
   */
  public async validateJWT(
    token: string,
  ): Promise<{ status: boolean; user: UsersEntity | null }> {
    const manageToken: IUseToken | string = useToken(token);

    // Token is invalid
    if (!token || Array.isArray(token)) {
      this.logger.error('Token is invalid');

      return { status: false, user: null };
    }

    // Token is invalid
    if (typeof manageToken === 'string') {
      this.logger.error('Token inválido');

      return { status: false, user: null };
    }

    // token expirado
    if (manageToken.isExpired) {
      this.logger.error('Token expirado');

      return { status: false, user: null };
    }

    // capturamos el id del usuario
    const { userId } = manageToken;

    // user
    const user = await this.userService.findUserById(userId, {
      userId: manageToken.userId,
      userAccess: manageToken.role,
    });

    if (!user) {
      this.logger.error('Invalid user');

      return { status: false, user: null };
    }
    
    // si todo es valido
    return { status: true, user: user };
  }
}
