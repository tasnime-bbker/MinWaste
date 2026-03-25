import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemStatus } from './annonce.entity';

@Injectable()
export class AnnonceService {
  constructor(private prisma: PrismaService) {}

  private transformItem(item: any) {
    if (!item) return null;
    const { owner, photos, ...itemData } = item;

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

    const ownerReviews = Array.isArray(owner?.reviewsReceived)
      ? owner.reviewsReceived.map((review: any) => ({
          id: review.id,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt,
          reviewerName: review.reviewer?.displayName ?? `User ${review.reviewerId}`,
        }))
      : [];

    return {
      ...itemData,
      location: {
        lat: item.locationLat,
        lng: item.locationLng,
        addr: item.locationAddr,
      },
      ownerName: owner?.displayName || 'Unknown',
      fraudScore: item.fraudScore ? parseFloat(item.fraudScore.toString()) : null,
      priceValue: item.priceValue ? parseFloat(item.priceValue.toString()) : null,
      photos: photoArray,
      owner: owner
        ? {
            ...owner,
            badges: Array.isArray(owner.badges) ? owner.badges : [],
            fraudScore: owner.fraudScore ? parseFloat(owner.fraudScore.toString()) : 0,
          }
        : null,
      ownerReviews,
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
            fraudScore: true,
            reviewsReceived: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: {
                reviewer: {
                  select: {
                    id: true,
                    displayName: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map((item) => this.transformItem(item));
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
            fraudScore: true,
            reviewsReceived: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: {
                reviewer: {
                  select: {
                    id: true,
                    displayName: true,
                  },
                },
              },
            },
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
            fraudScore: true,
            reviewsReceived: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: {
                reviewer: {
                  select: {
                    id: true,
                    displayName: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map((item) => this.transformItem(item));
  }

  async findByStatus(status: ItemStatus | string) {
    const items = await this.prisma.item.findMany({
      where: { status: status as any },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
            fraudScore: true,
            reviewsReceived: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: {
                reviewer: {
                  select: {
                    id: true,
                    displayName: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map((item) => this.transformItem(item));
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
            fraudScore: true,
            reviewsReceived: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: {
                reviewer: {
                  select: {
                    id: true,
                    displayName: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return items.map((item) => this.transformItem(item));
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
