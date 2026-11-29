import { forwardRef, Module } from "@nestjs/common";
import { UsersModule } from "../users/users.module.js";
import { WebsocketsService } from "./websockets/websockets.service.js";
import { WebsocketsGateway } from "./websockets/websockets.gateway.js";
import { MqttProviderModule } from "./mqtt-provider.module.js";

@Module({
  imports: [forwardRef(() => UsersModule), forwardRef(() => MqttProviderModule)],
  providers: [WebsocketsService, WebsocketsGateway],
  exports: [WebsocketsService, WebsocketsGateway],
})
export class WebsocketsProviderModule {}
