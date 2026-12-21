import { forwardRef, Module } from '@nestjs/common';
import { DevicesService } from './services/devices.service.js';
import { DeviceSettingsService } from './services/device-settings.service.js';
import { DevicesController } from './controllers/devices.controller.js';
import { DeviceSettingsController } from './controllers/device-settings.controller.js';
import { UsersModule } from '../users/users.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeviceSettingsEntity } from './entities/device-settings.entity.js';
import { DevicesEntity } from './entities/devices.entity.js';
import { MqttProviderModule } from '../providers/mqtt-provider.module.js';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    forwardRef(() => MqttProviderModule),
    //forwardRef(() => WebsocketsProviderModule),
    TypeOrmModule.forFeature([DevicesEntity, DeviceSettingsEntity]),
  ],
  providers: [DevicesService, DeviceSettingsService],
  controllers: [DevicesController, DeviceSettingsController],
  exports: [DevicesService, DeviceSettingsService],
})
export class DevicesModule {}
