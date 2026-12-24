// src/modules/logs/services/logs.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LOG_LEVEL } from '../../../constants/logs.js';
import { CreateLogDto } from '../dtos/create-log.dto.js';
import { PurgeLogsDto } from '../dtos/purge-logs.dto.js';
import { QueryLogsDto } from '../dtos/query-logs.dto.js';
import { LogsEntity } from '../entities/logs.entity.js';

export interface LogsListResponse {
  status: boolean;
  total: number;
  limit: number;
  offset: number;
  logs: LogsEntity[];
}

@Injectable()
export class LogsService {
  private readonly logger = new Logger(LogsService.name);

  constructor(
    @InjectRepository(LogsEntity)
    private readonly logsRepository: Repository<LogsEntity>,
  ) {}

  /**
   * Inserta un nuevo registro de log en base de datos.
   */
  public async create(dto: CreateLogDto): Promise<LogsEntity> {
    const entity = this.logsRepository.create({
      level: dto.level ?? LOG_LEVEL.INFO,
      source: dto.source.slice(0, 50),
      action: dto.action ? dto.action.slice(0, 100) : null,
      message: dto.message.slice(0, 2000),
      metadata: dto.metadata ?? null,
      userId: dto.userId ?? null,
      username: dto.username ?? null,
      deviceId: dto.deviceId ?? null,
      ip: dto.ip ? dto.ip.slice(0, 45) : null,
      fingerprint: dto.fingerprint ? dto.fingerprint.slice(0, 64) : null,
    });

    return await this.logsRepository.save(entity);
  }

  /**
   * Inserta un log sin propagar errores para no interrumpir flujos críticos (p. ej. login).
   */
  public async safeCreate(dto: CreateLogDto): Promise<void> {
    try {
      await this.create(dto);
    } catch (error) {
      this.logger.error(
        `No se pudo guardar el log (${dto.source}/${dto.action ?? 'no-action'}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  /**
   * Consulta logs paginados con filtros por nivel, origen, acción, usuario, dispositivo, búsqueda y fechas.
   */
  public async findAll(query: QueryLogsDto): Promise<LogsListResponse> {
    const limit = Math.min(query.limit ?? 50, 200);
    const offset = query.offset ?? 0;

    const qb = this.logsRepository
      .createQueryBuilder('log')
      .orderBy('log.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    if (query.level) {
      qb.andWhere('log.level = :level', { level: query.level });
    }

    if (query.source) {
      qb.andWhere('log.source = :source', { source: query.source });
    }

    if (query.action) {
      qb.andWhere('log.action = :action', { action: query.action });
    }

    if (query.userId) {
      qb.andWhere('log.userId = :userId', { userId: query.userId });
    }

    if (query.deviceId) {
      qb.andWhere('log.deviceId = :deviceId', { deviceId: query.deviceId });
    }

    if (query.fingerprint) {
      qb.andWhere('log.fingerprint = :fingerprint', {
        fingerprint: query.fingerprint,
      });
    }

    if (query.from) {
      qb.andWhere('log.createdAt >= :from', { from: query.from });
    }

    if (query.to) {
      qb.andWhere('log.createdAt <= :to', { to: query.to });
    }

    if (query.search) {
      const search = `%${query.search.trim()}%`;
      qb.andWhere(
        '(log.message ILIKE :search OR log.source ILIKE :search OR log.action ILIKE :search OR log.username ILIKE :search)',
        { search },
      );
    }

    const [logs, total] = await qb.getManyAndCount();

    return {
      status: true,
      total,
      limit,
      offset,
      logs,
    };
  }

  /**
   * Elimina logs anteriores a N días (opcionalmente filtrados por nivel).
   */
  public async purge(
    query: PurgeLogsDto,
  ): Promise<{ status: boolean; deleted: number }> {
    const days = query.olderThanDays ?? 30;
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const qb = this.logsRepository
      .createQueryBuilder()
      .delete()
      .from(LogsEntity)
      .where('created_at < :cutoff', { cutoff });

    if (query.level) {
      qb.andWhere('level = :level', { level: query.level });
    }

    const result = await qb.execute();

    return {
      status: true,
      deleted: result.affected ?? 0,
    };
  }
}
