// src/modules/devices/controllers/device-settings.controller.ts

import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Access } from '../../auth/decorators/access.decorator.js';
import { GetUserInfo } from '../../auth/decorators/user.info.decorator.js';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import type { IUserInfo } from '../../auth/intefaces/auth.interface.js';
import { DeviceSettingsService } from '../services/device-settings.service.js';
import { DevicesService } from '../services/devices.service.js';

@Controller('devices')
@UseGuards(AuthGuard, AccessLevelGuard)
export class DeviceSettingsController {
  constructor(
    private readonly deviceSettingsService: DeviceSettingsService,
    private readonly devicesService: DevicesService,
  ) {}

  @Access('ADMIN')
  @Get(':deviceId/settings')
  public async getSettings(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    const settings =
      await this.deviceSettingsService.getSettingsByDeviceId(deviceId);

    return {
      status: true,
      message: settings
        ? 'Device settings retrieved'
        : 'No settings reported yet',
      settings: settings ?? null,
    };
  }

  @Access('ADMIN')
  @Put(':deviceId/settings/platform')
  public async updatePlatformSettings(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @Body() platformData: Record<string, any>,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    const settings = await this.deviceSettingsService.updatePlatformData(
      deviceId,
      platformData,
    );

    return {
      status: true,
      message: 'Platform settings updated',
      settings,
    };
  }

  @Access('ADMIN')
  @Post(':deviceId/settings/push/wifi')
  public async pushWifi(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    return this.deviceSettingsService.pushToDevice(deviceId, 'update_wifi');
  }

  @Access('ADMIN')
  @Post(':deviceId/settings/push/mqtt')
  public async pushMqtt(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    return this.deviceSettingsService.pushToDevice(deviceId, 'update_mqtt');
  }

  @Access('ADMIN')
  @Post(':deviceId/settings/push/time')
  public async pushTime(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    return this.deviceSettingsService.pushToDevice(deviceId, 'update_time');
  }

  @Access('ADMIN')
  @Post(':deviceId/settings/pull')
  public async pullSettings(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    return this.deviceSettingsService.requestDeviceReport(deviceId);
  }

  @Access('ADMIN')
  @Post(':deviceId/restart')
  public async restartDevice(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    return this.deviceSettingsService.restartDevice(deviceId);
  }

  @Access('ADMIN')
  @Post(':deviceId/restore')
  public async restoreDevice(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    await this.devicesService.findDeviceById(deviceId, userInfo);
    return this.deviceSettingsService.restoreDevice(deviceId);
  }
}
