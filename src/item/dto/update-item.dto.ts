import { IsString, IsOptional, IsNumber, IsDateString, IsEnum, IsArray } from 'class-validator';
import { ItemStatus, PriceType } from '@prisma/client';

export class UpdateItemDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsString()
  category: string;

  @IsArray()
  @IsOptional()
  photos?: string[];

  @IsNumber()
  locationLat: number;

  @IsNumber()
  locationLng: number;

  @IsString()
  locationAddr: string;

  @IsEnum(ItemStatus)
  status: ItemStatus;

  @IsNumber()
  quantity: number;

  @IsEnum(PriceType)
  priceType: PriceType;

  @IsNumber()
  priceValue: number;

  @IsDateString()
  @IsOptional()
  expiresAt?: string;
}
