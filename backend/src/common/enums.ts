/**
 * Exported enums from Prisma schema
 * These are type-safe references to database enums
 */

export enum ItemStatus {
  EXPIRED = 'EXPIRED',
  ACTIVE = 'ACTIVE',
  HIDDEN = 'HIDDEN',
  UNAVAILABLE = 'UNAVAILABLE',
}

export enum PriceType {
  FREE = 'FREE',
  UNIT = 'UNIT',
  BULK = 'BULK',
}

export enum Role {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum TxStatus {
  CANCELED = 'CANCELED',
  PENDING = 'PENDING',
  CONFIRMED_SENDER = 'CONFIRMED_SENDER',
  CONFIRMED = 'CONFIRMED',
}
