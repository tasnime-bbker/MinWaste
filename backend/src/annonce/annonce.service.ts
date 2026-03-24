import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AnnonceService {
  private ensureOwnerReputationSchemaPromise: Promise<void> | null = null;

  constructor(private prisma: PrismaService) {}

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
      ownerName: owner?.displayName || 'Unknown',
      fraudScore: item.fraudScore ? parseFloat(item.fraudScore.toString()) : null,
      priceValue: item.priceValue ? parseFloat(item.priceValue.toString()) : null,
      photos: photoArray, // Array of blob names - frontend uses /api/storage/photos/{blobName}
    };
  }

  async findAll(includeHidden: boolean = false) {
    const items = await this.prisma.item.findMany({
      where: includeHidden ? {} : { status: { not: 'HIDDEN' } },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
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
            points: true,
            badges: true,
          },
        },
      },
    });
    return this.transformItem(item);
  }

  async findByCategory(category: string, includeHidden: boolean = false) {
    const items = await this.prisma.item.findMany({
      where: {
        category,
        ...(includeHidden ? {} : { status: { not: 'HIDDEN' } }),
      },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map(item => this.transformItem(item));
  }

  async findByStatus(status: any) {
    const items = await this.prisma.item.findMany({
      where: { status },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map(item => this.transformItem(item));
  }

  async findByOwnerId(ownerId: string, includeHidden: boolean = false) {
    const items = await this.prisma.item.findMany({
      where: {
        ownerId,
        ...(includeHidden ? {} : { status: { not: 'HIDDEN' } }),
      },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map(item => this.transformItem(item));
  }

  async updateStatus(id: string, status: any) {
    const item = await this.prisma.item.update({
      where: { id },
      data: { status },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
          },
        },
      },
    });
    return this.transformItem(item);
  }

  async delete(id: string) {
    const item = await this.prisma.item.delete({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
          },
        },
      },
    });
    return this.transformItem(item);
  }
}
