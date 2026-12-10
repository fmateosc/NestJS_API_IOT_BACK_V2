
// src/modules/profiles/entities/profiles.entity.ts
import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import type { Relation } from 'typeorm';
import { BaseEntity } from '../../../config/base.entity.js';
import type { UsersEntity } from '../../users/entities/users.entity.js';
import { EncryptionTransformer } from '../transformers/encryption.transformer.js';

@Entity({ name: 'profiles' })
export class ProfileEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 100, nullable: true, default: 'sin-imagen.png' })
  avatar: string | null;

  /** Código ISO 3166-1 alfa-2 (ES, MX...). */
  @Column({ type: 'varchar', length: 2, nullable: true, default: 'ES' })
  country: string | null;

  /** Formato E.164, por ejemplo +34600111222. */
  @Column({ type: 'varchar', length: 16, nullable: true })
  phone: string | null;

  @Column({ type: 'boolean', default: false })
  emailEnableSend: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  telegramChatId: string | null;

  /** Cifrado en base de datos. */
  @Column({
    type: 'text',
    nullable: true,
    transformer: new EncryptionTransformer(),
  })
  telegramBotToken: string | null;

  @Column({ type: 'boolean', default: false })
  telegramEnableSend: boolean;

  @OneToOne('UsersEntity', (user: UsersEntity) => user.profile, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'user_id' })
  user: Relation<UsersEntity>;
}
