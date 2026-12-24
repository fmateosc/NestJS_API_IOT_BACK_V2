// src/modules/logs/logs.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogsController } from './controllers/logs.controller.js';
import { LogsEntity } from './entities/logs.entity.js';
import { LogsService } from './services/logs.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([LogsEntity])],
  providers: [LogsService],
  controllers: [LogsController],
  exports: [LogsService],
})
export class LogsModule {}
