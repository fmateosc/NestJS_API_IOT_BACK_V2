// src/modules/general-settings/entities/general-settings.entity.ts

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../config/base.entity.js';

@Entity({ name: 'general_settings_app' })
export class GeneralSettingsAppEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 100, default: 'Atlantic/Canary' })
  timezone: string;

  @Column({ type: 'varchar', length: 100, default: 'sin-imagen.png' })
  logo: string;

  @Column({ type: 'varchar', length: 100, default: 'sin-imagen.png' })
  favicon: string;

  @Column({ type: 'varchar', length: 50, default: 'IOT CLOUD' })
  applicationName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  siteDescription: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  keywords: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  copyright: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  facebookUrl: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  twitterUrl: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  youtubeUrl: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  contactAddress: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  contactEmail: string | null;

  /** Formato E.164, por ejemplo +34600111222. */
  @Column({ type: 'varchar', length: 16, nullable: true })
  phone: string | null;
}

