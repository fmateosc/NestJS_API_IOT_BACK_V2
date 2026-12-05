import { Module } from '@nestjs/common';
import { GeneralSettingsService } from './services/general-settings.service.js';
import { GeneralSettingsController } from './controllers/general-settings.controller.js';

@Module({
  providers: [GeneralSettingsService],
  controllers: [GeneralSettingsController]
})
export class GeneralSettingsModule {}
