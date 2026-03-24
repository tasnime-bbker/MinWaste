import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AnnonceService {
  constructor(private prisma: PrismaService) {}

  private transformItem(item: any) {
    if (!item) return null;
    const { owner, ...itemData } = item;
    return {
      ...itemData,
      ownerName: owner?.displayName || 'Unknown',
      fraudScore: item.fraudScore ? parseFloat(item.fraudScore.toString()) : null,
      priceValue: item.priceValue ? parseFloat(item.priceValue.toString()) : null,
    };
  }

  async findAll() {
    const items = await this.prisma.item.findMany({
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

  async findByCategory(category: string) {
    const items = await this.prisma.item.findMany({
      where: { category },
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

  async findByOwnerId(ownerId: string) {
    const items = await this.prisma.item.findMany({
      where: { ownerId },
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
}
