import { Module } from '@nestjs/common';
import { AnnonceService } from './annonce.service';
import { AnnonceResolver } from './annonce.resolver';
import { AnnonceController, AdminAnnonceController } from './annonce.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [AnnonceResolver, AnnonceService],
  controllers: [AnnonceController, AdminAnnonceController],
})
export class AnnonceModule {}
