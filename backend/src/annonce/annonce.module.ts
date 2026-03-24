import { Module } from '@nestjs/common';
import { AnnonceService } from './annonce.service';
import { AnnonceController, AdminAnnonceController } from './annonce.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [AnnonceService],
  controllers: [AnnonceController, AdminAnnonceController],
})
export class AnnonceModule {}
