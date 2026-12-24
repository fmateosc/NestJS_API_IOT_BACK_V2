// src/modules/logs/dtos/create-log.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  EmptyToNull,
  Trim,
} from '../../../common/decorators/transform.decorators.js';
import { LOG_LEVEL } from '../../../constants/logs.js';

/**
 * DTO para registrar un nuevo evento en el sistema.
 */
export class CreateLogDto {
  @ApiPropertyOptional({
    description: 'Nivel de severidad del evento',
    enum: LOG_LEVEL,
    default: LOG_LEVEL.INFO,
  })
  @IsOptional()
  @IsEnum(LOG_LEVEL)
  level?: LOG_LEVEL;

  @ApiProperty({
    description: 'Módulo o servicio que genera el evento',
    example: 'mqtt',
    maxLength: 50,
  })
  @Trim()
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  source: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Código estable del evento para filtrar y agrupar',
    example: 'auth.login.failed',
    maxLength: 100,
  })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  action?: string | null;

  @ApiProperty({
    description: 'Descripción legible del evento (máximo 2000 caracteres)',
    example: 'Dispositivo desconectado inesperadamente',
    maxLength: 2000,
  })
  @Trim()
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  message: string;

  @ApiPropertyOptional({
    type: Object,
    nullable: true,
    description: 'Datos de contexto adicionales (sin secretos ni tokens)',
    example: { clientId: 'esp32-01', reason: 'timeout' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown> | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'UUID del usuario asociado al evento',
    format: 'uuid',
  })
  @EmptyToNull()
  @IsOptional()
  @IsUUID()
  userId?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Nombre de usuario en el momento del evento',
    example: 'admin',
    maxLength: 100,
  })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  username?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'UUID del dispositivo asociado al evento',
    format: 'uuid',
  })
  @EmptyToNull()
  @IsOptional()
  @IsUUID()
  deviceId?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Dirección IPv4 o IPv6 de origen',
    example: '192.168.1.50',
    maxLength: 45,
  })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(45)
  ip?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Hash para agrupar repeticiones del mismo evento',
    maxLength: 64,
  })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  fingerprint?: string | null;
}
