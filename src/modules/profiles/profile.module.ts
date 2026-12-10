import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfileService } from './services/profile.service.js';
import { ProfileController } from './controllers/profile.controller.js';
import { ProfileEntity } from './entities/profiles.entity.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [UsersModule, TypeOrmModule.forFeature([ProfileEntity])],
  providers: [ProfileService],
  controllers: [ProfileController],
  exports: [ProfileService, TypeOrmModule],
})
export class ProfileModule {}
