import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { BadgeService } from './badge.service';
import { CreateBadgeDto } from './dto/create-badge.dto';
import { UpdateBadgeDto } from './dto/update-badge.dto';
import { BadgeResponseDto } from './dto/badge-response.dto';

@Controller('api/badges')
export class BadgeController {
  constructor(private readonly badgeService: BadgeService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createBadgeDto: CreateBadgeDto): Promise<BadgeResponseDto> {
    return this.badgeService.create(createBadgeDto);
  }

  @Get()
  async findAll(): Promise<BadgeResponseDto[]> {
    return this.badgeService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<BadgeResponseDto> {
    return this.badgeService.findOne(id);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateBadgeDto: UpdateBadgeDto,
  ): Promise<BadgeResponseDto> {
    return this.badgeService.update(id, updateBadgeDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    return this.badgeService.remove(id);
  }
}
