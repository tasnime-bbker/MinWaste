import { Module } from '@nestjs/common';
import { AnnonceService } from './annonce.service';
import { AnnonceController, AdminAnnonceController } from './annonce.controller';
import { AnnonceResolver } from './annonce.resolver';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [AnnonceService, AnnonceResolver],
  controllers: [AnnonceController, AdminAnnonceController],
})
export class AnnonceModule {}
