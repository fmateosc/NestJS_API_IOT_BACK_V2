// src/modules/general-settings/controllers/general-settings.controller.ts

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import { Access } from '../../auth/decorators/access.decorator.js';
import {
  GeneralSettingsService,
  GetGeneralSettingsResponse,
  SaveGeneralSettingsResponse,
} from '../services/general-settings.service.js';
import { GeneralSettingsAppDto } from '../dtos/general-settings.dto.js';
import { UpdateGeneralSettingsDto } from '../dtos/update.general-settings.dto.js';
import { GeneralSettingsAppEntity } from '../entities/general-settings.entity.js';

@Controller('general-settings')
@UseGuards(AuthGuard, AccessLevelGuard)
export class GeneralSettingsController {
  constructor(
    private readonly generalSettingsService: GeneralSettingsService,
  ) {}

  /**
   * @description Devuelve la configuración general de la aplicación (marca,
   * contacto y redes). No contiene secretos, así que la puede leer cualquier
   * usuario autenticado.
   * @returns {Promise<GetGeneralSettingsResponse>} Configuración o `settings: null`.
   */
  @Get()
  public async getSettings(): Promise<GetGeneralSettingsResponse> {
    const settings = await this.generalSettingsService.findSettings();

    if (!settings) {
      return {
        status: false,
        message: 'No configuration found',
        settings: null,
      };
    }

    return {
      status: true,
      message: 'Configuration found',
      settings: settings,
    };
  }

  // add new general settings (registro único, solo ROOT)
  @Access('ROOT')
  @Post('register')
  public async createSettings(
    @Body() newSettingsData: GeneralSettingsAppDto,
  ): Promise<SaveGeneralSettingsResponse> {
    return await this.generalSettingsService.createSettings(newSettingsData);
  }

  // update general settings by id (solo ROOT)
  @Access('ROOT')
  @Put('update/:settingId')
  public async updateSettingById(
    @Param('settingId', ParseUUIDPipe) settingId: string,
    @Body() updatedSettingData: UpdateGeneralSettingsDto,
  ): Promise<SaveGeneralSettingsResponse> {
    return await this.generalSettingsService.updateSettingById(
      updatedSettingData,
      settingId,
    );
  }

  // eliminar configuración general (solo ROOT)
  @Access('ROOT')
  @Delete('delete/:settingId')
  public async deleteSettingById(
    @Param('settingId', ParseUUIDPipe) settingId: string,
  ): Promise<{ status: boolean; settings: GeneralSettingsAppEntity }> {
    return await this.generalSettingsService.deleteSettingById(settingId);
  }
}
