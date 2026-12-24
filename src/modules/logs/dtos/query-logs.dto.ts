// src/modules/logs/dtos/query-logs.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../../common/decorators/transform.decorators.js';
import { PaginationDto } from '../../../common/dtos/pagination.dto.js';
import { LOG_LEVEL } from '../../../constants/logs.js';

/**
 * DTO para consultar y filtrar el listado paginado de logs.
 */
export class QueryLogsDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filtrar por nivel de severidad',
    enum: LOG_LEVEL,
  })
  @IsOptional()
  @IsEnum(LOG_LEVEL)
  level?: LOG_LEVEL;

  @ApiPropertyOptional({
    description: 'Filtrar por módulo de origen',
    example: 'mqtt',
    maxLength: 50,
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  source?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por código de acción',
    example: 'auth.login.failed',
    maxLength: 100,
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  action?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por UUID de dispositivo',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  deviceId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por fingerprint de agrupación',
    maxLength: 64,
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  fingerprint?: string;

  @ApiPropertyOptional({
    description: 'Fecha inicial del rango de búsqueda (ISO 8601)',
    type: String,
    format: 'date-time',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    description: 'Fecha final del rango de búsqueda (ISO 8601)',
    type: String,
    format: 'date-time',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;
}
