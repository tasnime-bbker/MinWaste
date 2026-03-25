import { ObjectType, Field, Float, Int, registerEnumType } from '@nestjs/graphql';
import { ItemStatus, PriceType } from '@prisma/client';

// Register Prisma enums for GraphQL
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

  @Field(() => Float, { nullable: true })
  fraudScore?: number;
}

@ObjectType()
export class OwnerReview {
  @Field()
  id: string;

  @Field(() => Int)
  rating: number;

  @Field({ nullable: true })
  comment?: string;

  @Field()
  createdAt: Date;

  @Field()
  reviewerName: string;
}

@ObjectType()
export class Annonce {
  @Field()
  id: string;

  @Field()
  ownerId: string;

  @Field()
  title: string;

  @Field()
  description: string;

  @Field()
  category: string;

  @Field(() => [String])
  photos: string[];

  @Field(() => Location, { nullable: true })
  location?: Location;

  @Field(() => ItemStatus)
  status: ItemStatus;

  @Field(() => Float, { nullable: true })
  fraudScore?: number;

  @Field()
  createdAt: Date;

  @Field({ nullable: true })
  expiresAt?: Date;

  @Field(() => Int)
  quantity: number;

  @Field(() => PriceType)
  priceType: PriceType;

  @Field(() => Float)
  priceValue: number;

  @Field(() => Owner, { nullable: true })
  owner?: Owner;

  @Field(() => [OwnerReview], { nullable: true })
  ownerReviews?: OwnerReview[];
}
