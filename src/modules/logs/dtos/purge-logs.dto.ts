// src/modules/logs/dtos/purge-logs.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { LOG_LEVEL } from '../../../constants/logs.js';

/**
 * DTO para purgar logs antiguos según días de retención y nivel opcional.
 */
export class PurgeLogsDto {
  @ApiPropertyOptional({
    description: 'Eliminar registros con más de N días de antigüedad',
    example: 30,
    minimum: 1,
    default: 30,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  olderThanDays?: number;

  @ApiPropertyOptional({
    description: 'Limitar la purga a un nivel de severidad específico',
    enum: LOG_LEVEL,
  })
  @IsOptional()
  @IsEnum(LOG_LEVEL)
  level?: LOG_LEVEL;
}
