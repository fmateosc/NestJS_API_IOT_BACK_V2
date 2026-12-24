// src/app.module.ts

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import typeorm from './config/typeorm.js';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { DevicesModule } from './modules/devices/devices.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { HttpProviderModule } from './modules/providers/http-provider.module.js';
import { MessagesModule } from './modules/messages/messages.module.js';
import { MailProviderModule } from './modules/providers/mail/mail.module.js';
import { TaskModule } from './modules/schedules/task/task.module.js';
import { GeneralSettingsModule } from './modules/general-settings/general-settings.module.js';
import { ProfileModule } from './modules/profiles/profile.module.js';
import { EmqxModule } from './modules/emqx/emqx.module.js';
import { LogsModule } from './modules/logs/logs.module.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    ConfigModule.forRoot({
      isGlobal: true,
      load: [typeorm],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const config = configService.get<TypeOrmModuleOptions>('typeorm');

        if (!config) {
          throw new Error('Missing TypeORM configuration');
        }
        return config;
      },
    }),
    UsersModule,
    AuthModule,
    DevicesModule,
    SettingsModule,
    HttpProviderModule,
    MessagesModule,
    MailProviderModule,
    TaskModule,
    GeneralSettingsModule,
    ProfileModule,
    EmqxModule,
    LogsModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
