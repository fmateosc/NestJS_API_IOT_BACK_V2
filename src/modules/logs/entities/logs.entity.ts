// src/modules/logs/entities/logs.entity.ts
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../config/base.entity.js';
import { LOG_LEVEL } from '../../../constants/logs.js';

/**
 * Registro de eventos del sistema. Solo se inserta y se purga por antigüedad.
 * Sin claves foráneas: un log debe sobrevivir al borrado del usuario o del dispositivo.
 */
@Entity({ name: 'logs' })
@Index('IDX_logs_created_at', ['createdAt']) // purga por antigüedad
@Index('IDX_logs_level_created_at', ['level', 'createdAt']) // «errores de hoy»
@Index('IDX_logs_source_created_at', ['source', 'createdAt']) // «todo lo de mqtt»
@Index('IDX_logs_device_created_at', ['deviceId', 'createdAt']) // historial de un dispositivo
@Index('IDX_logs_fingerprint', ['fingerprint']) // agrupar repeticiones

export class LogsEntity extends BaseEntity {
  @Column({ type: 'enum', enum: LOG_LEVEL, default: LOG_LEVEL.INFO })
  level: LOG_LEVEL;

  /** Módulo que lo genera: auth, users, devices, mqtt, emqx, tasks... */
  @Column({ type: 'varchar', length: 50 })
  source: string;

  /** Código estable del evento (auth.login.failed, device.created...). Sirve para filtrar y contar. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  action: string | null;

  /** Texto legible. El servicio debe limitarlo (p. ej. 2000 caracteres). */
  @Column({ type: 'text' })
  message: string;

  /** Datos de contexto. Nunca contraseñas, tokens ni cuerpos de petición completos. */
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  /** Usuario en el momento del evento (copia, sin relación). */
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ type: 'text', nullable: true })
  username: string | null;

  @Column({ type: 'uuid', nullable: true })
  deviceId: string | null;

  /** IPv4 o IPv6 (máximo 45 caracteres). */
  @Column({ type: 'varchar', length: 45, nullable: true })
  ip: string | null;

  /** Hash de (level, source, action, message) para agrupar repeticiones. Opcional. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  fingerprint: string | null;

  /** Veces que se repitió el evento dentro de la ventana de agrupación. `updatedAt` es la última. */
  @Column({ type: 'int', default: 1 })
  occurrences: number;
}
