// src/modules/logs/logs.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { LogsController } from './controllers/logs.controller.js';
import { LogsEntity } from './entities/logs.entity.js';
import { LogsService } from './services/logs.service.js';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    TypeOrmModule.forFeature([LogsEntity]),
  ],
  providers: [LogsService],
  controllers: [LogsController],
  exports: [LogsService],
})
export class LogsModule {}
