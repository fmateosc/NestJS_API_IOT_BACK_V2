// src/modules/general-settings/dtos/general-settings-app.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsEmail,
  IsOptional,
  IsString,
  IsTimeZone,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator'
import { EmptyToNull, Trim } from '../../../common/decorators/transform.decorators.js'

/** Deben coincidir con las longitudes de GeneralSettingsAppEntity. */
const MAX = {
  timezone: 100,
  file: 100,
  applicationName: 50,
  text: 500,
  copyright: 100,
  url: 100,
  address: 150,
  email: 100,
} as const

/** Solo un nombre de archivo de imagen: sin rutas, sin `..`, sin barras. */
const IMAGE_FILE = /^\w[\w.-]*\.(png|jpe?g|webp|svg|gif|ico)$/i
/** E.164: «+» y de 7 a 15 dígitos, sin empezar por 0. */
const E164 = /^\+[1-9]\d{6,14}$/

const httpsOnly = { protocols: ['https'], require_protocol: true }

/**
 * Ajustes generales de la aplicación (marca, contacto y redes).
 * Todos los campos son opcionales: lo que no se envía toma el valor por defecto de la entidad.
 * Los campos NOT NULL ignoran `null`; los nullable lo admiten para poder borrarse.
 */
export class GeneralSettingsAppDto {
  @ApiPropertyOptional({ description: 'Zona horaria IANA', example: 'Atlantic/Canary' })
  @Trim()
  @IsOptional()
  @IsTimeZone({ message: 'La zona horaria debe ser un identificador IANA válido, como Europe/Madrid.' })
  @MaxLength(MAX.timezone)
  timezone?: string

  @ApiPropertyOptional({ description: 'Nombre del archivo del logotipo', example: 'logo.png' })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(MAX.file, { message: 'El nombre del logotipo no puede superar $constraint1 caracteres.' })
  @Matches(IMAGE_FILE, { message: 'El logotipo debe ser un nombre de archivo de imagen (png, jpg, webp, svg, gif o ico), sin rutas.' })
  logo?: string

  @ApiPropertyOptional({ description: 'Nombre del archivo del favicon', example: 'favicon.ico' })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(MAX.file, { message: 'El nombre del favicon no puede superar $constraint1 caracteres.' })
  @Matches(IMAGE_FILE, { message: 'El favicon debe ser un nombre de archivo de imagen (png, jpg, webp, svg, gif o ico), sin rutas.' })
  favicon?: string

  @ApiPropertyOptional({ description: 'Nombre de la aplicación', example: 'IOT CLOUD' })
  @Trim()
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El nombre de la aplicación debe tener al menos $constraint1 caracteres.' })
  @MaxLength(MAX.applicationName, { message: 'El nombre de la aplicación no puede superar $constraint1 caracteres.' })
  applicationName?: string

  @ApiPropertyOptional({ type: String, nullable: true, description: 'Descripción del sitio (meta description)' })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(MAX.text, { message: 'La descripción no puede superar $constraint1 caracteres.' })
  siteDescription?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, description: 'Palabras clave separadas por comas' })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(MAX.text, { message: 'Las palabras clave no pueden superar $constraint1 caracteres.' })
  keywords?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: '© 2026 Gamma Automations' })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(MAX.copyright, { message: 'El copyright no puede superar $constraint1 caracteres.' })
  copyright?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://facebook.com/miempresa' })
  @EmptyToNull()
  @IsOptional()
  @IsUrl(httpsOnly, { message: 'La URL de Facebook debe empezar por https://.' })
  @MaxLength(MAX.url, { message: 'La URL de Facebook no puede superar $constraint1 caracteres.' })
  facebookUrl?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://x.com/miempresa' })
  @EmptyToNull()
  @IsOptional()
  @IsUrl(httpsOnly, { message: 'La URL de X (Twitter) debe empezar por https://.' })
  @MaxLength(MAX.url, { message: 'La URL de X (Twitter) no puede superar $constraint1 caracteres.' })
  twitterUrl?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://youtube.com/@miempresa' })
  @EmptyToNull()
  @IsOptional()
  @IsUrl(httpsOnly, { message: 'La URL de YouTube debe empezar por https://.' })
  @MaxLength(MAX.url, { message: 'La URL de YouTube no puede superar $constraint1 caracteres.' })
  youtubeUrl?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Calle Mayor 1, Las Palmas' })
  @EmptyToNull()
  @IsOptional()
  @IsString()
  @MaxLength(MAX.address, { message: 'La dirección no puede superar $constraint1 caracteres.' })
  contactAddress?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: 'contacto@midominio.com' })
  @EmptyToNull()
  @IsOptional()
  @IsEmail({}, { message: 'El correo de contacto no es válido.' })
  @MaxLength(MAX.email, { message: 'El correo de contacto no puede superar $constraint1 caracteres.' })
  contactEmail?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, example: '+34600111222', description: 'Teléfono en formato E.164' })
  @EmptyToNull()
  @IsOptional()
  @Matches(E164, { message: 'El teléfono debe estar en formato internacional, por ejemplo +34600111222.' })
  phone?: string | null
}