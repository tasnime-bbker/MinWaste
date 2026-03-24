import { IsString, IsOptional, IsNumber, IsDateString, IsEnum, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { ItemStatus, PriceType } from '../../common/enums';

export class CreateItemDto {
  @IsString()
  ownerId: string;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsString()
  category: string;

  @IsArray()
  @IsOptional()
  photos?: string[];

  @Type(() => Number)
  @IsNumber()
  locationLat: number;

  @Type(() => Number)
  @IsNumber()
  locationLng: number;

  @IsString()
  locationAddr: string;

  @IsEnum(ItemStatus)
  status: ItemStatus;

  @Type(() => Number)
  @IsNumber()
  quantity: number;

  @IsEnum(PriceType)
  priceType: PriceType;

  @Type(() => Number)
  @IsNumber()
  priceValue: number;

  @IsString()
  @IsOptional()
  expiresAt?: string;
}
