// src/modules/general-settings/services/general-settings.service.ts

import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GeneralSettingsAppEntity } from '../entities/general-settings.entity.js';
import { GeneralSettingsAppDto } from '../dtos/general-settings.dto.js';
import { UpdateGeneralSettingsDto } from '../dtos/update.general-settings.dto.js';

export interface GetGeneralSettingsResponse {
  status: boolean;
  message: string;
  settings: GeneralSettingsAppEntity | null;
}

export interface SaveGeneralSettingsResponse {
  status: boolean;
  message: string;
  settings: GeneralSettingsAppEntity;
}

@Injectable()
export class GeneralSettingsService {
  constructor(
    @InjectRepository(GeneralSettingsAppEntity)
    private readonly generalSettingsRepository: Repository<GeneralSettingsAppEntity>,
  ) {}

  /**
   * @description Crea la configuración general de la aplicación. Es un
   * registro único (singleton): si ya existe una fila, rechaza con 400.
   * @param {GeneralSettingsAppDto} newSettingsData - Datos validados del alta.
   * @returns {Promise<SaveGeneralSettingsResponse>} Configuración creada.
   */
  public async createSettings(
    newSettingsData: GeneralSettingsAppDto,
  ): Promise<SaveGeneralSettingsResponse> {
    const configSave = await this.generalSettingsRepository.count();

    if (configSave) {
      throw new HttpException(
        'Configurations are already available',
        HttpStatus.BAD_REQUEST,
      );
    }

    const savedSettings =
      await this.generalSettingsRepository.save(newSettingsData);

    return {
      status: true,
      message: 'Configuración creada correctamente',
      settings: savedSettings,
    };
  }

  /**
   * @description Devuelve la configuración general (registro único) o `null`
   * si aún no se ha dado de alta. No contiene secretos: todos los campos son
   * públicos (marca, contacto y redes).
   * @returns {Promise<GeneralSettingsAppEntity | null>} Configuración o nulo.
   */
  public async findSettings(): Promise<GeneralSettingsAppEntity | null> {
    const queryBuilder = this.generalSettingsRepository.createQueryBuilder();

    return await queryBuilder.getOne();
  }

  /**
   * @description Busca la configuración por su Id o lanza 404.
   * @param {string} settingId - UUID de la configuración.
   * @returns {Promise<GeneralSettingsAppEntity>} Configuración encontrada.
   */
  public async findSettingById(
    settingId: string,
  ): Promise<GeneralSettingsAppEntity> {
    const settingResult = await this.generalSettingsRepository
      .createQueryBuilder('setting')
      .where({ id: settingId })
      .getOne();

    if (!settingResult) {
      throw new HttpException(
        `Setting with Id: "${settingId}" not found`,
        HttpStatus.NOT_FOUND,
      );
    }

    return settingResult;
  }

  /**
   * @description Actualiza la configuración por su Id. Tras actualizar vuelve
   * a leer la fila para devolver la entidad persistida (no el DTO mezclado).
   * @param {UpdateGeneralSettingsDto} updateSettingData - Campos a modificar.
   * @param {string} settingId - UUID de la configuración.
   * @returns {Promise<SaveGeneralSettingsResponse>} Configuración actualizada.
   */
  public async updateSettingById(
    updateSettingData: UpdateGeneralSettingsDto,
    settingId: string,
  ): Promise<SaveGeneralSettingsResponse> {
    await this.findSettingById(settingId);

    await this.generalSettingsRepository.update(settingId, updateSettingData);

    const updatedSetting = await this.findSettingById(settingId);

    return {
      status: true,
      message: 'Configuration updated successfully',
      settings: updatedSetting,
    };
  }

  /**
   * @description Elimina la configuración por su Id. Si el borrado falla,
   * restaura la fila previamente leída.
   * @param {string} settingId - UUID de la configuración.
   * @returns {Promise<{ status: boolean; settings: GeneralSettingsAppEntity }>}
   * La configuración eliminada.
   */
  public async deleteSettingById(
    settingId: string,
  ): Promise<{ status: boolean; settings: GeneralSettingsAppEntity }> {
    const existingSetting = await this.findSettingById(settingId);

    try {
      await this.generalSettingsRepository.delete(settingId);

      return {
        status: true,
        settings: existingSetting,
      };
    } catch (error) {
      await this.generalSettingsRepository.save(existingSetting);

      throw new HttpException(
        'Failed to delete settings. setting was restored.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
