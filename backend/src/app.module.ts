import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ItemModule } from './item/item.module';
import { StorageModule } from './storage/storage.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [PrismaModule, StorageModule, ItemModule, AiModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
