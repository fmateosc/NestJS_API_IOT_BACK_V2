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
import { GetUserInfo } from '../../auth/decorators/user.info.decorator.js';
import type { IUserInfo } from '../../auth/intefaces/auth.interface.js';
import { LogsService } from '../../logs/services/logs.service.js';
import { LOG_LEVEL } from '../../../constants/logs.js';

@Controller('settings')
@UseGuards(AuthGuard, AccessLevelGuard)
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
    private readonly logsService: LogsService,
  ) {}

  // add new Settings
  @Access('ROOT')
  @Post('register')
  public async createNewSettings(
    @Body() newSettingsData: GeneralSettinsDto,
    @GetUserInfo() userInfo: IUserInfo,
  ): Promise<SaveSettingsResponse> {
    const result = await this.settingsService.createNewSettings(newSettingsData);
    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'settings',
      action: 'settings.created',
      message: 'Configuración del sistema creada',
      userId: userInfo.userId,
    });
    return result;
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
    @GetUserInfo() userInfo: IUserInfo,
  ): Promise<{ status: boolean; setting: GeneralSettingsEntity }> {
    const result = await this.settingsService.deleteSettingById(settingId);
    await this.logsService.safeCreate({
      level: LOG_LEVEL.WARN,
      source: 'settings',
      action: 'settings.deleted',
      message: `Configuración del sistema eliminada (${settingId})`,
      userId: userInfo.userId,
      metadata: { settingId },
    });
    return result;
  }

  // update a setting by id
  @Access('ROOT')
  @Put('update/:settingId')
  public async updateUserById(
    @Param('settingId', ParseUUIDPipe) settingId: string,
    @Body() updatedSettingData: UpdaGeneralSettinsDto,
    @GetUserInfo() userInfo: IUserInfo,
  ): Promise<SaveSettingsResponse> {
    const result = await this.settingsService.updateSettingById(
      updatedSettingData,
      settingId,
    );
    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'settings',
      action: 'settings.updated',
      message: `Configuración del sistema actualizada (${settingId})`,
      userId: userInfo.userId,
      metadata: { settingId },
    });
    return result;
  }
}
