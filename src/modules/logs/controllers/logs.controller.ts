// src/modules/logs/controllers/logs.controller.ts
import { Controller, Delete, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Access } from '../../auth/decorators/access.decorator.js';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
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
  ): Promise<{ status: boolean; deleted: number }> {
    return await this.logsService.purge(query);
  }
}
