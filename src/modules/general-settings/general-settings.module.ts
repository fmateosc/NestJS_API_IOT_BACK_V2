import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeneralSettingsService } from './services/general-settings.service.js';
import { GeneralSettingsController } from './controllers/general-settings.controller.js';
import { GeneralSettingsAppEntity } from './entities/general-settings.entity.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [UsersModule, TypeOrmModule.forFeature([GeneralSettingsAppEntity])],
  providers: [GeneralSettingsService],
  controllers: [GeneralSettingsController],
  exports: [GeneralSettingsService, TypeOrmModule],
})
export class GeneralSettingsModule {}
