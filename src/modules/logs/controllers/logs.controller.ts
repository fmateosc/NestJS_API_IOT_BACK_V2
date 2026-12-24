// src/modules/logs/controllers/logs.controller.ts
import { Controller, Delete, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '../../auth/decorators/access.decorator.js';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import { LOG_LEVEL } from '../../../constants/logs.js';
import { GetUserInfo } from '../../auth/decorators/user.info.decorator.js';
import type { IUserInfo } from '../../auth/intefaces/auth.interface.js';
import { PurgeLogsDto } from '../dtos/purge-logs.dto.js';
import { QueryLogsDto } from '../dtos/query-logs.dto.js';
import { LogsListResponse, LogsService } from '../services/logs.service.js';

@ApiTags('Logs')
@ApiBearerAuth()
@Controller('logs')
@UseGuards(AuthGuard, AccessLevelGuard)
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Access('ROOT')
  @Get()
  public async findAll(@Query() query: QueryLogsDto): Promise<LogsListResponse> {
    return await this.logsService.findAll(query);
  }

  @Access('ROOT')
  @Delete('purge')
  public async purge(
    @Query() query: PurgeLogsDto,
    @GetUserInfo() userInfo: IUserInfo,
  ): Promise<{ status: boolean; deleted: number }> {
    const result = await this.logsService.purge(query);
    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'logs',
      action: 'logs.purged',
      message: `Purga de logs ejecutada: ${result.deleted} registros eliminados`,
      userId: userInfo.userId,
      metadata: {
        deleted: result.deleted,
        olderThanDays: query.olderThanDays ?? 30,
        level: query.level ?? null,
      },
    });
    return result;
  }
}
