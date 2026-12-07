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

  // add new settings
  public async createNewSettings(newSettingsData: GeneralSettinsDto): Promise<{
    status: boolean;
    message: string;
    settings: GeneralSettingsEntity;
  }> {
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
      settings: savedSettings,
    };
  }

  // find settings
  public async findGeneralSettings(): Promise<GeneralSettingsEntity | null> {
    const queryBuilder = this.settingsRepository.createQueryBuilder();

    return await queryBuilder.getOne();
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
  ): Promise<{
    status: boolean;
    message: string;
    setting: GeneralSettingsEntity;
  }> {
    const existingSetting = await this.findSettingById(settingId);

    await this.settingsRepository.update(settingId, updateSettingData);

    await this.mqttService.tryInitializeSettingsWithRetry();
    await this.emqxApiService.refreshSettings();

    return {
      status: true,
      message: 'Configuration updated successfully',
      setting: { ...existingSetting, ...updateSettingData },
    };
  }
}
