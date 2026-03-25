import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ItemStatus } from '@prisma/client';

@Injectable()
export class AnnonceService {
  constructor(private prisma: PrismaService) {}

  private normalizePhotos(photos: unknown): string[] {
    if (Array.isArray(photos)) {
      return photos.map((value) => String(value));
    }

    return [];
  }

  private transformAnnonce(annonce: any) {
    if (!annonce) {
      return null;
    }

    return {
      ...annonce,
      photos: this.normalizePhotos(annonce.photos),
      location: {
        lat: annonce.locationLat,
        lng: annonce.locationLng,
        addr: annonce.locationAddr,
      },
      fraudScore: annonce.fraudScore ? parseFloat(annonce.fraudScore.toString()) : 0,
      priceValue: annonce.priceValue ? parseFloat(annonce.priceValue.toString()) : 0,
      owner: annonce.owner
        ? {
            ...annonce.owner,
            fraudScore: annonce.owner.fraudScore ? parseFloat(annonce.owner.fraudScore.toString()) : 0,
            badges: Array.isArray(annonce.owner.badges) ? annonce.owner.badges : [],
          }
        : null,
      ownerReviews: Array.isArray(annonce.owner?.reviewsReceived)
        ? annonce.owner.reviewsReceived.map((review: any) => ({
            id: review.id,
            rating: review.rating,
            comment: review.comment,
            createdAt: review.createdAt,
            reviewerName: review.reviewer?.displayName ?? `User ${review.reviewerId}`,
          }))
        : [],
    };
  }

  async findAll() {
    const annonces = await this.prisma.item.findMany({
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
    return annonces.map(a => this.transformAnnonce(a));
  }

  async findOne(id: string) {
    const annonce = await this.prisma.item.findUnique({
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
    return this.transformAnnonce(annonce);
  }

  async findByCategory(category: string) {
    const annonces = await this.prisma.item.findMany({
      where: { category },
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
    return annonces.map(a => this.transformAnnonce(a));
  }

  async findByStatus(status: ItemStatus) {
    const annonces = await this.prisma.item.findMany({
      where: { status },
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
    return annonces.map(a => this.transformAnnonce(a));
  }

  async findByOwnerId(ownerId: string) {
    const annonces = await this.prisma.item.findMany({
      where: { ownerId },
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
    return annonces.map(a => this.transformAnnonce(a));
  }
}
