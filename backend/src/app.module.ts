import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ItemModule } from './item/item.module';
import { StorageModule } from './storage/storage.module';
import { AiModule } from './ai/ai.module';
import { UserModule } from './user/user.module';
import { AnnonceModule } from './annonce/annonce.module';
import { BadgeModule } from './badge/badge.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';

@Module({
  imports: [PrismaModule, StorageModule, ItemModule, AiModule, UserModule, AnnonceModule, BadgeModule, LeaderboardModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
