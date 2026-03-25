import { IsString, IsNumber, IsOptional, Min, MinLength } from 'class-validator';

export class CreateBadgeDto {
  @IsString()
  name: string;

  @IsString()
  @MinLength(10)
  description: string;

  @IsString()
  icon: string;

  @IsNumber()
  @Min(1)
  pointsRequired: number;
}
