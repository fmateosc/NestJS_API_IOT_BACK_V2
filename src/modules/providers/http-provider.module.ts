// src/modules/providers/http-provider.module.ts

import { Global, Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { EmqxApiService } from './http/emqx-api.service.js';
import { SettingsModule } from '../settings/settings.module.js';
import { MqttProviderModule } from './mqtt-provider.module.js';
import { WebsocketsProviderModule } from './websockets-provider.module.js';

@Global()
@Module({
  imports: [
    HttpModule,
    SettingsModule,
    MqttProviderModule,
    WebsocketsProviderModule,
  ],
  providers: [EmqxApiService],
  exports: [
    HttpModule,
    EmqxApiService,
    MqttProviderModule,
    WebsocketsProviderModule,
  ],
})
export class HttpProviderModule {}
