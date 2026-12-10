// src/modules/profiles/dtos/update.profile.dto.ts

import { PartialType } from "@nestjs/swagger";
import { ProfileDto } from "./profiles.dto.js";

/**
 * @description DTO parcial para estructurar las cargas útiles (payloads) de actualización de un perfil.
 * Infiere y transita la superficialidad (Opcional) de todas las reglas del `ProfileDto` maestro.
 */
export class UpdateprofileDto extends PartialType(ProfileDto) {}