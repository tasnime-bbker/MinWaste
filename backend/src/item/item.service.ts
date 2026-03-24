import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AzureStorageService } from '../storage/azure-storage.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { ItemStatus, PriceType } from '../common/enums';

@Injectable()
export class ItemService {
  constructor(
    private prisma: PrismaService,
    private azureStorageService: AzureStorageService,
  ) {}

  private transformItem(item: any) {
    if (!item) return null;
    const { owner, photos, ...itemData } = item;
    
    // Parse photos JSON - stored as array of blob names
    let photoArray: string[] = [];
    if (photos) {
      try {
        photoArray = typeof photos === 'string' ? JSON.parse(photos) : photos;
        if (!Array.isArray(photoArray)) {
          photoArray = [];
        }
      } catch (e) {
        photoArray = [];
      }
    }

    return {
      ...itemData,
      ownerName: owner?.displayName || 'Unknown',  // ← Add owner name to response
      fraudScore: item.fraudScore ? parseFloat(item.fraudScore.toString()) : null,
      priceValue: item.priceValue ? parseFloat(item.priceValue.toString()) : null,
      photos: photoArray,
    };
  }

  private formatDateForPrisma(dateString?: string): string | null {
    if (!dateString) return null;
    
    // Si c'est juste une date YYYY-MM-DD, ajouter l'heure
    if (dateString.length === 10) {
      return `${dateString}T00:00:00Z`;
    }
    
    return dateString;
  }



  async create(createItemDto: CreateItemDto, photoBlobName?: string | null) {
    if (!createItemDto.ownerId) {
      throw new BadRequestException('ownerId is required');
    }

    // Vérifier que l'utilisateur existe
    const user = await this.prisma.user.findUnique({
      where: { id: createItemDto.ownerId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const item = await this.prisma.item.create({
      data: {
        ownerId: createItemDto.ownerId,
        title: createItemDto.title,
        description: createItemDto.description,
        category: createItemDto.category,
        photos: photoBlobName ? [photoBlobName] : [],
        locationLat: createItemDto.locationLat,
        locationLng: createItemDto.locationLng,
        locationAddr: createItemDto.locationAddr,
        status: createItemDto.status || ItemStatus.ACTIVE,
        quantity: createItemDto.quantity || 1,
        priceType: createItemDto.priceType || PriceType.FREE,
        priceValue: createItemDto.priceValue,
        expiresAt: this.formatDateForPrisma(createItemDto.expiresAt),
      },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return this.transformItem(item);
  }

  async findAll() {
    const items = await this.prisma.item.findMany({
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
          },
        },
        transactions: {
          include: {
            receiver: true,
          },
        },
      },
    });
    return items.map(item => this.transformItem(item));
  }

  async findOne(id: string) {
    const item = await this.prisma.item.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
          },
        },
        transactions: {
          include: {
            receiver: true,
            review: true,
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }

    return this.transformItem(item);
  }

  async findByOwner(ownerId: string) {
    const items = await this.prisma.item.findMany({
      where: { ownerId },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
          },
        },
        transactions: true,
      },
    });
    return items.map(item => this.transformItem(item));
  }

  async update(id: string, updateItemDto: UpdateItemDto) {
    const item = await this.findOne(id);

    const updatedItem = await this.prisma.item.update({
      where: { id },
      data: {
        title: updateItemDto.title ?? item.title,
        description: updateItemDto.description ?? item.description,
        category: updateItemDto.category ?? item.category,
        locationLat: updateItemDto.locationLat ?? item.locationLat,
        locationLng: updateItemDto.locationLng ?? item.locationLng,
        locationAddr: updateItemDto.locationAddr ?? item.locationAddr,
        status: updateItemDto.status ?? item.status,
        quantity: updateItemDto.quantity ?? item.quantity,
        priceType: updateItemDto.priceType ?? item.priceType,
        priceValue: updateItemDto.priceValue ?? item.priceValue,
        expiresAt: updateItemDto.expiresAt ? this.formatDateForPrisma(updateItemDto.expiresAt) : item.expiresAt,
      },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return this.transformItem(updatedItem);
  }

  async remove(id: string) {
    const item = await this.findOne(id);

    // Supprimer les transactions associées d'abord
    await this.prisma.transaction.deleteMany({
      where: { itemId: id },
    });

    return this.prisma.item.delete({
      where: { id },
    });
  }

  async getItemStats() {
    const total = await this.prisma.item.count();
    const byStatus = await this.prisma.item.groupBy({
      by: ['status'],
      _count: true,
    });

    return {
      total,
      byStatus,
    };
  }

  async addPhoto(itemId: string, photoBlobName: string) {
    const item = await this.findOne(itemId);
    const photos = Array.isArray(item.photos) ? item.photos : [];

    const updatedItem = await this.prisma.item.update({
      where: { id: itemId },
      data: {
        photos: [...photos, photoBlobName],
      },      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
          },
        },
      },    });

    return updatedItem;
  }
}
