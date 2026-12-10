// src/modules/profiles/services/profile.service.ts

import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileEntity } from '../entities/profiles.entity.js';
import { UpdateprofileDto } from '../dtos/update.profile.dto.js';

/**
 * @description Proyección pública (segura) del perfil de usuario.
 * Nunca expone el `telegramBotToken` en claro; en su lugar devuelve el flag
 * booleano `hasTelegramBotToken` que indica si el secreto está configurado.
 */
export interface PublicProfile {
  id: string;
  avatar: string | null;
  country: string | null;
  phone: string | null;
  emailEnableSend: boolean;
  telegramChatId: string | null;
  hasTelegramBotToken: boolean;
  telegramEnableSend: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface GetProfileResponse {
  status: boolean;
  message: string;
  profile: PublicProfile | null;
}

export interface SaveProfileResponse {
  status: boolean;
  message: string;
  profile: PublicProfile;
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(ProfileEntity)
    private readonly profileRepository: Repository<ProfileEntity>,
  ) {}

  /**
   * @description Convierte la entidad completa (con el token descifrado por el
   * EncryptionTransformer) en su proyección pública, enmascarando el secreto
   * como flag booleano para que nunca salga de la API en claro.
   * @param {ProfileEntity} profile - Entidad completa del perfil.
   * @returns {PublicProfile} Proyección segura para respuestas HTTP.
   */
  public toPublicProfile(profile: ProfileEntity): PublicProfile {
    return {
      id: profile.id,
      avatar: profile.avatar ?? null,
      country: profile.country ?? null,
      phone: profile.phone ?? null,
      emailEnableSend: profile.emailEnableSend,
      telegramChatId: profile.telegramChatId ?? null,
      hasTelegramBotToken: !!profile.telegramBotToken,
      telegramEnableSend: profile.telegramEnableSend,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  /**
   * @description Busca el perfil asociado a un usuario por su Id.
   * @param {string} userId - Id del usuario autenticado.
   * @returns {Promise<ProfileEntity | null>} Entidad del perfil o `null` si aún no existe.
   */
  public async findProfileByUserId(
    userId: string,
  ): Promise<ProfileEntity | null> {
    return await this.profileRepository.findOne({
      where: { user: { id: userId } },
    });
  }

  /**
   * @description Devuelve el perfil del usuario autenticado en su proyección
   * pública (sin secretos en claro). Retorna `null` si aún no tiene perfil.
   * @param {string} userId - Id del usuario autenticado.
   * @returns {Promise<GetProfileResponse>} Perfil enmascarado o nulo.
   */
  public async findMyProfile(userId: string): Promise<GetProfileResponse> {
    const profile = await this.findProfileByUserId(userId);

    if (!profile) {
      return {
        status: false,
        message: 'Perfil no encontrado',
        profile: null,
      };
    }

    return {
      status: true,
      message: 'Perfil encontrado',
      profile: this.toPublicProfile(profile),
    };
  }

  /**
   * @description Actualiza el perfil del usuario autenticado. Si el usuario aún
   * no tiene perfil, lo crea (upsert). Un `telegramBotToken` vacío o ausente
   * conserva el valor actual; solo se reemplaza cuando llega un valor nuevo.
   * La respuesta pasa por la proyección pública para no filtrar el secreto.
   * @param {string} userId - Id del usuario autenticado.
   * @param {UpdateprofileDto} updateProfileData - Payload parcial validado.
   * @returns {Promise<SaveProfileResponse>} Perfil actualizado y enmascarado.
   */
  public async updateMyProfile(
    userId: string,
    updateProfileData: UpdateprofileDto,
  ): Promise<SaveProfileResponse> {
    // Un token vacío significa "mantener el actual", nunca sobrescribir con ''
    if (
      updateProfileData.telegramBotToken !== undefined &&
      !updateProfileData.telegramBotToken?.trim()
    ) {
      delete updateProfileData.telegramBotToken;
    }

    const existingProfile = await this.findProfileByUserId(userId);

    if (!existingProfile) {
      const newProfile = this.profileRepository.create({
        ...updateProfileData,
        user: { id: userId },
      });
      const savedProfile = await this.profileRepository.save(newProfile);

      return {
        status: true,
        message: 'Perfil creado correctamente',
        profile: this.toPublicProfile(savedProfile),
      };
    }

    await this.profileRepository.update(existingProfile.id, updateProfileData);

    const updatedProfile = await this.findProfileByUserId(userId);

    if (!updatedProfile) {
      throw new HttpException(
        'Error al recuperar el perfil actualizado',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      status: true,
      message: 'Perfil actualizado correctamente',
      profile: this.toPublicProfile(updatedProfile),
    };
  }
}
