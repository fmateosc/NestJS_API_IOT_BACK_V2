import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfileService } from './services/profile.service.js';
import { ProfileController } from './controllers/profile.controller.js';
import { ProfileEntity } from './entities/profiles.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([ProfileEntity])],
  providers: [ProfileService],
  controllers: [ProfileController],
  exports: [ProfileService, TypeOrmModule],
})
export class ProfileModule {}
