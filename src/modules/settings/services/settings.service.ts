// src/modules/settings/services/settings.service.ts

import {
  forwardRef,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GeneralSettingsEntity } from '../entities/settings.entity.js';
import { GeneralSettinsDto } from '../dtos/settings.dto.js';
import { MqttService } from '../../providers/mqtt/mqtt.service.js';
import { EmqxApiService } from '../../providers/http/emqx-api.service.js';
import { UpdaGeneralSettinsDto } from '../dtos/update.settings.dto.js';

/**
 * @description Proyección pública (segura) de la configuración general.
 * Nunca expone secretos en claro; en su lugar devuelve flags booleanos
 * `hasXxx` que indican si el secreto está configurado en la base de datos.
 */
export interface PublicGeneralSettings {
  id: string;
  timezone: string;
  emqxApiKey: string | null;
  hasEmqxApiSecretKey: boolean;
  emqxAppHost: string | null;
  emqxAppPort: number | null;
  mqttApiUser: string | null;
  hasMqttApiPassword: boolean;
  mqttApiPort: number | null;
  apiCoreHost: string | null;
  apiCorePort: number | null;
  hasTelegramBotToken: boolean;
  smtpHost: string | null;
  smtpUser: string | null;
  hasSmtpPassword: boolean;
  smtpPort: number | null;
  smtpSecure: boolean | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface GetSettingsResponse {
  status: boolean;
  message: string;
  settings: PublicGeneralSettings | null;
}

export interface SaveSettingsResponse {
  status: boolean;
  message: string;
  settings: PublicGeneralSettings;
}

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(GeneralSettingsEntity)
    private readonly settingsRepository: Repository<GeneralSettingsEntity>,
    @Inject(forwardRef(() => MqttService))
    private readonly mqttService: MqttService,
    @Inject(forwardRef(() => EmqxApiService))
    private readonly emqxApiService: EmqxApiService,
  ) {}

  /**
   * @description Convierte la entidad completa (con secretos descifrados por el
   * EncryptionTransformer) en su proyección pública, enmascarando los secretos
   * como flags booleanos para que nunca salgan de la API en claro.
   * @param {GeneralSettingsEntity} settings - Entidad completa de configuración.
   * @returns {PublicGeneralSettings} Proyección segura para respuestas HTTP.
   */
  public toPublicSettings(
    settings: GeneralSettingsEntity,
  ): PublicGeneralSettings {
    return {
      id: settings.id,
      timezone: settings.timezone,
      emqxApiKey: settings.emqxApiKey ?? null,
      hasEmqxApiSecretKey: !!settings.emqxApiSecretKey,
      emqxAppHost: settings.emqxAppHost ?? null,
      emqxAppPort: settings.emqxAppPort ?? null,
      mqttApiUser: settings.mqttApiUser ?? null,
      hasMqttApiPassword: !!settings.mqttApiPassword,
      mqttApiPort: settings.mqttApiPort ?? null,
      apiCoreHost: settings.apiCoreHost ?? null,
      apiCorePort: settings.apiCorePort ?? null,
      hasTelegramBotToken: !!settings.telegramBotToken,
      smtpHost: settings.smtpHost ?? null,
      smtpUser: settings.smtpUser ?? null,
      hasSmtpPassword: !!settings.smtpPassword,
      smtpPort: settings.smtpPort ?? null,
      smtpSecure: settings.smtpSecure ?? null,
      createdAt: settings.createdAt,
      updatedAt: settings.updatedAt,
    };
  }

  // add new settings
  public async createNewSettings(
    newSettingsData: GeneralSettinsDto,
  ): Promise<SaveSettingsResponse> {
    const configSave = await this.settingsRepository.count();

    if (configSave) {
      throw new HttpException(
        'Configurations are already available',
        HttpStatus.BAD_REQUEST,
      );
    }

    const savedSettings = await this.settingsRepository.save(newSettingsData);

    return {
      status: true,
      message: 'Configuración creada correctamente',
      settings: this.toPublicSettings(savedSettings),
    };
  }

  // find settings
  public async findGeneralSettings(): Promise<GeneralSettingsEntity | null> {
    const queryBuilder = this.settingsRepository.createQueryBuilder();

    return await queryBuilder.getOne();
  }

  /**
   * @description Devuelve la configuración general en su proyección pública
   * (sin secretos en claro). Retorna `null` si aún no existe configuración.
   * @returns {Promise<PublicGeneralSettings | null>} Configuración enmascarada o nulo.
   */
  public async findGeneralSettingsPublic(): Promise<PublicGeneralSettings | null> {
    const settings = await this.findGeneralSettings();

    return settings ? this.toPublicSettings(settings) : null;
  }

  // buscar una configuracion por el Id
  public async findSettingById(
    settingId: string,
  ): Promise<GeneralSettingsEntity> {
    const queryBuilder = this.settingsRepository
      .createQueryBuilder('setting')
      .where({ id: settingId });

    const settingResult = await queryBuilder.getOne();

    if (!settingResult) {
      throw new HttpException(
        `Setting with Id: "${settingId}" not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    return settingResult;
  }

  // delete a settings by Id
  public async deleteSettingById(
    settingId: string,
  ): Promise<{ status: boolean; setting: GeneralSettingsEntity }> {
    const existingSetting = await this.findSettingById(settingId); // filtro de usuario autorizado
    try {
      await this.settingsRepository.delete(settingId);

      return {
        status: true,
        setting: existingSetting,
      };
    } catch (error) {
      await this.settingsRepository.save(existingSetting);

      throw new HttpException(
        'Failed to delete cron job. setting was restored.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // Actualizar una configuracion por el Id
  public async updateSettingById(
    updateSettingData: UpdaGeneralSettinsDto,
    settingId: string,
  ): Promise<SaveSettingsResponse> {
    const existingSetting = await this.findSettingById(settingId);

    await this.settingsRepository.update(settingId, updateSettingData);

    await this.mqttService.tryInitializeSettingsWithRetry();
    await this.emqxApiService.refreshSettings();

    return {
      status: true,
      message: 'Configuration updated successfully',
      settings: this.toPublicSettings({
        ...existingSetting,
        ...updateSettingData,
      }),
    };
  }
}
