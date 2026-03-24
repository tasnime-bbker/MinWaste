import {
  Controller,
  Get,
  Param,
  Query,
  NotFoundException,
} from '@nestjs/common';
import { AnnonceService } from './annonce.service';
import { ItemResponseDto } from './dto/item-response.dto';
import { ItemStatus, PriceType } from './annonce.entity';

@Controller('api/announcements')
export class AnnonceController {
  constructor(private annonceService: AnnonceService) {}

  @Get()
  async getAllAnnouncements(
    @Query('category') category?: string,
    @Query('status') status?: ItemStatus,
    @Query('ownerId') ownerId?: string,
  ): Promise<ItemResponseDto[]> {
    if (category) {
      return this.annonceService.findByCategory(category);
    }
    if (status) {
      return this.annonceService.findByStatus(status);
    }
    if (ownerId) {
      return this.annonceService.findByOwnerId(ownerId);
    }
    return this.annonceService.findAll();
  }

  @Get('/category/:category')
  async getAnnouncementsByCategory(
    @Param('category') category: string,
  ): Promise<ItemResponseDto[]> {
    return this.annonceService.findByCategory(category);
  }

  @Get('/status/:status')
  async getAnnouncementsByStatus(
    @Param('status') status: ItemStatus,
  ): Promise<ItemResponseDto[]> {
    return this.annonceService.findByStatus(status);
  }

  @Get('/owner/:ownerId')
  async getAnnouncementsByOwner(
    @Param('ownerId') ownerId: string,
  ): Promise<ItemResponseDto[]> {
    return this.annonceService.findByOwnerId(ownerId);
  }

  @Get('/:id')
  async getAnnouncementById(
    @Param('id') id: string,
  ): Promise<ItemResponseDto> {
    const item = await this.annonceService.findOne(id);
    if (!item) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }
    return item;
  }
}
