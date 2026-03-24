import {
  Controller,
  Get,
  Put,
  Delete,
  Param,
  Body,
  Query,
  NotFoundException,
} from '@nestjs/common';
import { AnnonceService } from './annonce.service';
import { ItemResponseDto } from './dto/item-response.dto';
import { UpdateAnnouncementStatusDto } from './dto/update-announcement-status.dto';
import { ItemStatus, PriceType } from './annonce.entity';

@Controller('api/announcements')
export class AnnonceController {
  constructor(private annonceService: AnnonceService) {}

  // ============ PUBLIC ENDPOINTS (Hide HIDDEN items) ============
  @Get()
  async getAllAnnouncements(
    @Query('category') category?: string,
    @Query('status') status?: ItemStatus,
    @Query('ownerId') ownerId?: string,
    @Query('includeHidden') includeHidden?: string,
  ): Promise<ItemResponseDto[]> {
    const showHidden = includeHidden === 'true';
    
    if (category) {
      return this.annonceService.findByCategory(category, showHidden);
    }
    if (status) {
      return this.annonceService.findByStatus(status);
    }
    if (ownerId) {
      return this.annonceService.findByOwnerId(ownerId, showHidden);
    }
    return this.annonceService.findAll(showHidden);
  }

  @Get('/category/:category')
  async getAnnouncementsByCategory(
    @Param('category') category: string,
    @Query('includeHidden') includeHidden?: string,
  ): Promise<ItemResponseDto[]> {
    const showHidden = includeHidden === 'true';
    return this.annonceService.findByCategory(category, showHidden);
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
    @Query('includeHidden') includeHidden?: string,
  ): Promise<ItemResponseDto[]> {
    const showHidden = includeHidden === 'true';
    return this.annonceService.findByOwnerId(ownerId, showHidden);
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

  @Put('/:id/status')
  async updateAnnouncementStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateAnnouncementStatusDto,
  ): Promise<ItemResponseDto> {
    const item = await this.annonceService.updateStatus(
      id,
      updateStatusDto.status,
    );
    if (!item) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }
    return item;
  }

  @Delete('/:id')
  async deleteAnnouncement(
    @Param('id') id: string,
  ): Promise<ItemResponseDto> {
    const item = await this.annonceService.delete(id);
    if (!item) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }
    return item;
  }
}

// ============ ADMIN ENDPOINTS (Always show HIDDEN items) ============
@Controller('api/admin/announcements')
export class AdminAnnonceController {
  constructor(private annonceService: AnnonceService) {}

  @Get()
  async getAllAnnouncements(
    @Query('category') category?: string,
    @Query('status') status?: ItemStatus,
    @Query('ownerId') ownerId?: string,
  ): Promise<ItemResponseDto[]> {
    // Always show hidden items (includeHidden = true)
    if (category) {
      return this.annonceService.findByCategory(category, true);
    }
    if (status) {
      return this.annonceService.findByStatus(status);
    }
    if (ownerId) {
      return this.annonceService.findByOwnerId(ownerId, true);
    }
    return this.annonceService.findAll(true);
  }

  @Get('/category/:category')
  async getAnnouncementsByCategory(
    @Param('category') category: string,
  ): Promise<ItemResponseDto[]> {
    return this.annonceService.findByCategory(category, true);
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
    return this.annonceService.findByOwnerId(ownerId, true);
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
