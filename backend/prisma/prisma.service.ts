// src/prisma.service.ts
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prisma: PrismaClient;
  private logger = new Logger('PrismaService');
  private pool: Pool;

  [key: string]: any;

  constructor() {
    const databaseUrl = process.env.DATABASE_URL || '';
    
    // Create a connection pool
    this.pool = new Pool({ connectionString: databaseUrl });
    
    // Create the Prisma adapter using the pool
    const adapter = new PrismaPg(this.pool);
    
    // Initialize PrismaClient with the adapter and logging options
    // Type assertion to handle Prisma v7 typing issues
    this.prisma = new PrismaClient({ 
      adapter: adapter as any,
      log: ['info', 'warn', 'error'],
    } as any);
  }

  async onModuleInit() {
    try {
      await this.prisma.$connect();
      this.logger.log('✅ Prisma connected successfully');
    } catch (error) {
      this.logger.error('❌ Failed to connect to Prisma:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.prisma.$disconnect();
    await this.pool.end();
  }

  // Provide direct access to models
  get user() {
    return this.prisma.user;
  }

  get item() {
    return this.prisma.item;
  }

  get message() {
    return this.prisma.message;
  }

  get transaction() {
    return this.prisma.transaction;
  }

  get review() {
    return this.prisma.review;
  }

  get badge() {
    return this.prisma.badge;
  }

  get notification() {
    return this.prisma.notification;
  }

  get $transaction() {
    return this.prisma.$transaction;
  }

  get $queryRaw() {
    return this.prisma.$queryRaw;
  }

  get $executeRaw() {
    return this.prisma.$executeRaw;
  }
}