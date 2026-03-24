import { ObjectType, Field, Float, Int, registerEnumType } from '@nestjs/graphql';

// Define enums locally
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

// Register enums for GraphQL
registerEnumType(ItemStatus, {
  name: 'ItemStatus',
});

registerEnumType(PriceType, {
  name: 'PriceType',
});

@ObjectType()
export class Location {
  @Field()
  lat: number;

  @Field()
  lng: number;

  @Field()
  addr: string;
}

@ObjectType()
export class Owner {
  @Field()
  id: string;

  @Field()
  displayName: string;

  @Field({ nullable: true })
  email?: string;

  @Field(() => Int, { nullable: true })
  points?: number;

  @Field(() => [String], { nullable: true })
  badges?: string[];
}

@ObjectType()
export class Item {
  @Field()
  id: string;

  @Field()
  title: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  category?: string;

  @Field(() => [String])
  photos: string[];

  @Field(() => Location, { nullable: true })
  location?: Location;

  @Field(() => ItemStatus)
  status: ItemStatus;

  @Field(() => [String], { nullable: true })
  suggestedCategory?: string[];

  @Field(() => Float, { nullable: true })
  fraudScore?: number;

  @Field()
  createdAt: Date;

  @Field({ nullable: true })
  expiresAt?: Date;

  @Field(() => Int, { nullable: true })
  quantity?: number;

  @Field(() => PriceType)
  priceType: PriceType;

  @Field(() => Float, { nullable: true })
  priceValue?: number;

  @Field(() => Owner, { nullable: true })
  owner?: Owner;
}
