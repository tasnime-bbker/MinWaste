import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  IsDateString,
  Matches,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { price_type } from '@prisma/client';
import {
  CANONICAL_CATEGORY_REGEX,
  normalizeItemCategory,
} from '../item-categories';

export class UpdateItemDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => normalizeItemCategory(value))
  @Matches(CANONICAL_CATEGORY_REGEX, {
    message:
      'category must use canonical format: lowercase with underscores (e.g. electronics, sports_equipment, baby_items)',
  })
  category?: string;

  @IsArray()
  @IsOptional()
  photos?: string[];

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  locationLat?: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  locationLng?: number;

  @IsString()
  @IsOptional()
  locationAddr?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  quantity?: number;

  @IsEnum(price_type)
  @IsOptional()
  priceType?: price_type;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  priceValue?: number;

  @IsDateString()
  @IsOptional()
  expiresAt?: string;
}
