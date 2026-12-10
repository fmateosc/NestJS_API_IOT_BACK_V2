// src/modules/profiles/dtos/profiles.dto.ts

import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Matches,
} from 'class-validator';

export class ProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  avatar?: string | null;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  country?: string | null;

  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{1,14}$/)
  phone?: string | null;

  @IsOptional()
  @IsBoolean()
  emailEnableSend?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  telegramChatId?: string | null;

  @IsOptional()
  @IsString()
  telegramBotToken?: string | null;

  @IsOptional()
  @IsBoolean()
  telegramEnableSend?: boolean;
}
