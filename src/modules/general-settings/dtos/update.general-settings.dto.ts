//src/modules/general-settings/dtos/update.general-settings.dto.ts

import { PartialType } from "@nestjs/swagger";
import { GeneralSettingsAppDto } from "./general-settings.dto.js";

export class UpdateGeneralSettingsDto extends PartialType(GeneralSettingsAppDto) { }