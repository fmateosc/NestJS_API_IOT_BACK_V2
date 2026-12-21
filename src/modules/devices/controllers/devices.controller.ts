import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PaginationDto } from '../../../common/dtos/pagination.dto.js';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import { DevicesService } from '../services/devices.service.js';
import { GetUserInfo } from '../../auth/decorators/user.info.decorator.js';
import type { IUserInfo } from '../../auth/intefaces/auth.interface.js';
import { DeviceDto } from '../dtos/devices.dto.js';
import { Access } from '../../auth/decorators/access.decorator.js';
import { UpdateDeviceDto } from '../dtos/update.device.dto.js';

@Controller('devices')
@UseGuards(AuthGuard, AccessLevelGuard)
export class DevicesController {
  constructor(private readonly deviceService: DevicesService) {}

  /**
   * @description Endpoint POST protegido que permite registrar un nuevo dispositivo físico.
   * Invoca al servicio que crea el equipo en DB y provisiona el Emqx Bridge.
   * @param {DeviceDto} newDeviceData - Payload JSON validado con la información base del dispositivo.
   * @param {IUserInfo} userInfo - Interface extraída del JWT inyectado por el Decorador Auth.
   * @returns {Promise<any>} Objeto con confirmación status, message y device creado.
   */
  @Access('ADMIN')
  @Post('register')
  public async createNewDevice(
    @Body() newDeviceData: DeviceDto,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    return await this.deviceService.createNewDevice(newDeviceData, userInfo);
  }

  @Access('ADMIN')
  @Get('all')
  public async findAllDevices(
    @Query() paginationDto: PaginationDto,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    return await this.deviceService.findAllDevices(paginationDto, userInfo);
  }

  /**
   * @description Endpoint GET protegido paramétrico para buscar la información completa de un Dispositivo específico.
   * Requiere que el Dispositivo exista y le pertenezca al usuario consultor si no es ROOT.
   * @param {string} deviceId - String param URL parseado a UUID.
   * @param {IUserInfo} userInfo - Interface inyectada.
   * @returns {Promise<any>} Instancia del dispositivo.
   */
  @Access('ADMIN')
  @Get('find/:deviceId')
  public async findDeviceById(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    return await this.deviceService.findDeviceById(deviceId, userInfo);
  }

  @Access('ADMIN')
  @Put('update/:deviceId')
  public async updateDeviceById(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @Body() updateDeviceData: UpdateDeviceDto,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    return await this.deviceService.updateDeviceById(
      updateDeviceData,
      deviceId,
      userInfo,
    );
  }

  @Access('ADMIN')
  @Delete('delete/:deviceId')
  public async deleteDeviceById(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @GetUserInfo() userInfo: IUserInfo,
  ) {
    return await this.deviceService.deleteDeviceById(deviceId, userInfo);
  }

  @Get('emqx/topics')
  public async testEmqxApi() {
    return await this.deviceService.testEmqxApi();
  }
}
