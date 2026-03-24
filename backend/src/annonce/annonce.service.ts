import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AnnonceStatus } from '@prisma/client';

@Injectable()
export class AnnonceService {
  private ensureOwnerReputationSchemaPromise: Promise<void> | null = null;

  constructor(private prisma: PrismaService) {}

  private async ensureOwnerReputationSchemaReady(): Promise<void> {
    if (this.ensureOwnerReputationSchemaPromise) {
      return this.ensureOwnerReputationSchemaPromise;
    }

    this.ensureOwnerReputationSchemaPromise = (async () => {
      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS stars DOUBLE PRECISION NOT NULL DEFAULT 0;
      `);

      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS stars_count INTEGER NOT NULL DEFAULT 0;
      `);

      await this.prisma.$executeRawUnsafe(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS seller_comments TEXT[] NOT NULL DEFAULT '{}';
      `);
    })();

    return this.ensureOwnerReputationSchemaPromise;
  }

  private transformAnnonce(annonce: any) {
    if (!annonce) return null;
    return {
      ...annonce,
      fraudScore: annonce.fraudScore ? parseFloat(annonce.fraudScore.toString()) : null,
      priceAmount: annonce.priceAmount ? parseFloat(annonce.priceAmount.toString()) : null,
    };
  }

  async findAll() {
    await this.ensureOwnerReputationSchemaReady();

    const annonces = await this.prisma.annonce.findMany({
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
            stars: true,
            starsCount: true,
            sellerComments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return annonces.map(a => this.transformAnnonce(a));
  }

  async findOne(id: number) {
    await this.ensureOwnerReputationSchemaReady();

    const annonce = await this.prisma.annonce.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
            stars: true,
            starsCount: true,
            sellerComments: true,
          },
        },
      },
    });
    return this.transformAnnonce(annonce);
  }

  async findByCategory(category: string) {
    await this.ensureOwnerReputationSchemaReady();

    const annonces = await this.prisma.annonce.findMany({
      where: { category },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
            stars: true,
            starsCount: true,
            sellerComments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return annonces.map(a => this.transformAnnonce(a));
  }

  async findByStatus(status: AnnonceStatus) {
    await this.ensureOwnerReputationSchemaReady();

    const annonces = await this.prisma.annonce.findMany({
      where: { status },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
            stars: true,
            starsCount: true,
            sellerComments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return annonces.map(a => this.transformAnnonce(a));
  }

  async findByOwnerId(ownerId: number) {
    await this.ensureOwnerReputationSchemaReady();

    const annonces = await this.prisma.annonce.findMany({
      where: { ownerId },
      include: {
        owner: {
          select: {
            id: true,
            displayName: true,
            email: true,
            points: true,
            badges: true,
            stars: true,
            starsCount: true,
            sellerComments: true,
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
