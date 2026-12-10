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
import {
  GetSettingsResponse,
  SaveSettingsResponse,
  SettingsService,
} from '../services/settings.service.js';
import { Access } from '../../auth/decorators/access.decorator.js';
import { GeneralSettinsDto } from '../dtos/settings.dto.js';
import { GeneralSettingsEntity } from '../entities/settings.entity.js';
import { UpdaGeneralSettinsDto } from '../dtos/update.settings.dto.js';

@Controller('settings')
@UseGuards(AuthGuard, AccessLevelGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // add new Settings
  @Access('ROOT')
  @Post('register')
  public async createNewSettings(
    @Body() newSettingsData: GeneralSettinsDto,
  ): Promise<SaveSettingsResponse> {
    return await this.settingsService.createNewSettings(newSettingsData);
  }

  /**
   * @description Devuelve la configuración general del sistema con los secretos
   * enmascarados (flags `hasXxx`). Es el endpoint consumido por la vista de
   * Configuración del frontend. Solo ROOT.
   * @returns {Promise<GetSettingsResponse>} Configuración pública o `settings: null`.
   */
  @Access('ROOT')
  @Get()
  public async getSettings(): Promise<GetSettingsResponse> {
    const settings = await this.settingsService.findGeneralSettingsPublic();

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

  // get existing settings
  @Access('ROOT')
  @Get('exists')
  public async getExistingSettings() {
    const settings = await this.settingsService.findGeneralSettings();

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

  // eliminar configuracion
  @Access('ROOT')
  @Delete('delete/:settingId')
  public async deleteTaskById(
    @Param('settingId', ParseUUIDPipe) settingId: string,
  ): Promise<{ status: boolean; setting: GeneralSettingsEntity }> {
    return await this.settingsService.deleteSettingById(settingId);
  }

  // update a setting by id
  @Access('ROOT')
  @Put('update/:settingId')
  public async updateUserById(
    @Param('settingId', ParseUUIDPipe) settingId: string,
    @Body() updatedSettingData: UpdaGeneralSettinsDto,
  ): Promise<SaveSettingsResponse> {
    return await this.settingsService.updateSettingById(
      updatedSettingData,
      settingId,
    );
  }
}
