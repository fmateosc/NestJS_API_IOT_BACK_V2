// src/modules/profiles/controllers/profile.controller.ts

import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AccessLevelGuard } from '../../auth/guard/access-level.guard.js';
import { AuthGuard } from '../../auth/guard/auth.guard.js';
import { Access } from '../../auth/decorators/access.decorator.js';
import { GetUserInfo } from '../../auth/decorators/user.info.decorator.js';
import type { IUserInfo } from '../../auth/intefaces/auth.interface.js';
import { UpdateprofileDto } from '../dtos/update.profile.dto.js';
import {
  GetProfileResponse,
  ProfileService,
  SaveProfileResponse,
} from '../services/profile.service.js';

@Controller('profile')
@UseGuards(AuthGuard, AccessLevelGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  /**
   * @description Devuelve el perfil del usuario autenticado con el secreto
   * enmascarado (flag `hasTelegramBotToken`). Accesible por cualquier usuario
   * con sesión válida (ADMIN o ROOT).
   * @param {IUserInfo} userInfo - Identidad extraída del JWT por el AuthGuard.
   * @returns {Promise<GetProfileResponse>} Perfil público o `profile: null`.
   */
  @Access('ADMIN', 'ROOT')
  @Get()
  public async getMyProfile(
    @GetUserInfo() userInfo: IUserInfo,
  ): Promise<GetProfileResponse> {
    return await this.profileService.findMyProfile(userInfo.userId);
  }

  /**
   * @description Actualiza (o crea si no existe) el perfil del usuario
   * autenticado. El `telegramBotToken` vacío conserva el valor actual.
   * @param {IUserInfo} userInfo - Identidad extraída del JWT por el AuthGuard.
   * @param {UpdateprofileDto} updateProfileData - Payload parcial validado.
   * @returns {Promise<SaveProfileResponse>} Perfil actualizado y enmascarado.
   */
  @Access('ADMIN', 'ROOT')
  @Put('update')
  public async updateMyProfile(
    @GetUserInfo() userInfo: IUserInfo,
    @Body() updateProfileData: UpdateprofileDto,
  ): Promise<SaveProfileResponse> {
    return await this.profileService.updateMyProfile(
      userInfo.userId,
      updateProfileData,
    );
  }
}
