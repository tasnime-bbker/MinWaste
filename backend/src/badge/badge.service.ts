import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBadgeDto } from './dto/create-badge.dto';
import { UpdateBadgeDto } from './dto/update-badge.dto';
import { BadgeResponseDto } from './dto/badge-response.dto';

@Injectable()
export class BadgeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createBadgeDto: CreateBadgeDto): Promise<BadgeResponseDto> {
    // Validate pointsRequired
    if (createBadgeDto.pointsRequired <= 0) {
      throw new BadRequestException('pointsRequired must be greater than 0');
    }

    // Check if badge name already exists
    const existingBadge = await this.prisma.badge.findUnique({
      where: { name: createBadgeDto.name },
    });

    if (existingBadge) {
      throw new ConflictException('Badge with this name already exists');
    }

    // Validate description length
    if (createBadgeDto.description.length < 10) {
      throw new BadRequestException(
        'Description must be at least 10 characters long',
      );
    }

    // Create the badge
    const badge = await this.prisma.badge.create({
      data: {
        name: createBadgeDto.name,
        description: createBadgeDto.description,
        icon: createBadgeDto.icon,
        pointsRequired: createBadgeDto.pointsRequired,
        usersEarned: 0,
      },
    });

    return BadgeResponseDto.fromEntity(badge);
  }

  async findAll(): Promise<BadgeResponseDto[]> {
    const badges = await this.prisma.badge.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return BadgeResponseDto.fromEntities(badges);
  }

  async findOne(id: string): Promise<BadgeResponseDto> {
    const badge = await this.prisma.badge.findUnique({
      where: { id },
    });

    if (!badge) {
      throw new NotFoundException(`Badge with id ${id} not found`);
    }

    return BadgeResponseDto.fromEntity(badge);
  }

  async update(
    id: string,
    updateBadgeDto: UpdateBadgeDto,
  ): Promise<BadgeResponseDto> {
    // Check if badge exists
    const badge = await this.prisma.badge.findUnique({
      where: { id },
    });

    if (!badge) {
      throw new NotFoundException(`Badge with id ${id} not found`);
    }

    // Check if name is being updated and if it's already taken
    if (
      updateBadgeDto.name &&
      updateBadgeDto.name !== badge.name
    ) {
      const existingBadge = await this.prisma.badge.findUnique({
        where: { name: updateBadgeDto.name },
      });

      if (existingBadge) {
        throw new ConflictException('Badge with this name already exists');
      }
    }

    // Validate pointsRequired if being updated
    if (
      updateBadgeDto.pointsRequired !== undefined &&
      updateBadgeDto.pointsRequired <= 0
    ) {
      throw new BadRequestException('pointsRequired must be greater than 0');
    }

    // Validate description length if being updated
    if (
      updateBadgeDto.description &&
      updateBadgeDto.description.length < 10
    ) {
      throw new BadRequestException(
        'Description must be at least 10 characters long',
      );
    }

    const updatedBadge = await this.prisma.badge.update({
      where: { id },
      data: updateBadgeDto,
    });

    return BadgeResponseDto.fromEntity(updatedBadge);
  }

  async remove(id: string): Promise<void> {
    const badge = await this.prisma.badge.findUnique({
      where: { id },
    });

    if (!badge) {
      throw new NotFoundException(`Badge with id ${id} not found`);
    }

    await this.prisma.badge.delete({
      where: { id },
    });
  }
}
