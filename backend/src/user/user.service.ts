import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserResponseDto } from './dto/user-response.dto';
import { UserStatisticsDto } from './dto/user-statistics.dto';
import { PaginatedUsersDto } from './dto/paginated-users.dto';
import { LeaderboardEntryDto } from './dto/leaderboard.dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  /**
   * Convert a Prisma User to UserResponseDto
   */
  private toUserResponseDto(
    user: any,
    announcementCount: number = 0,
  ): UserResponseDto {
    return {
      id: user.id,
      name: user.displayName || user.email,
      email: user.email,
      phone: user.phone || null,
      joinDate: user.createdAt.toISOString(),
      status: user.status.toLowerCase() as 'active' | 'suspended',
      role: user.role.toLowerCase() as 'user' | 'admin',
      announcements: announcementCount,
      points: user.points,
      deletedAt: user.deletedAt ? user.deletedAt.toISOString() : null,
    };
  }

  /**
   * Get all users with filtering and pagination
   * @param excludeDeleted - By default true (only active and suspended users)
   */
  async getAllUsers(
    page: number = 1,
    pageSize: number = 10,
    status?: string,
    role?: string,
    search?: string,
    excludeDeleted: boolean = true,
  ): Promise<PaginatedUsersDto> {
    const skip = (page - 1) * pageSize;

    // Build where conditions
    const where: any = {};

    // By default exclude soft-deleted users
    if (excludeDeleted) {
      where.deletedAt = null;
    }

    if (status && status !== 'all') {
      where.status = status.toUpperCase();
    }

    if (role && role !== 'all') {
      where.role = role.toUpperCase();
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Get total count
    const total = await this.prisma.user.count({ where });

    // Get users
    const users = await this.prisma.user.findMany({
      where,
      skip,
      take: pageSize,
      include: {
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Convert to response DTOs
    const data = users.map((user) =>
      this.toUserResponseDto(user, user.items?.length || 0),
    );

    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  /**
   * Get single user by ID
   * Throws error if user is soft-deleted
   */
  async getUserById(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (user.deletedAt) {
      throw new NotFoundException(
        `User with ID ${id} has been deleted and is not accessible`,
      );
    }

    return this.toUserResponseDto(user, user.items?.length || 0);
  }

  /**
   * Suspend a user
   */
  async suspendUser(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (user.deletedAt) {
      throw new BadRequestException(
        'Cannot suspend a deleted user. Restore user first.',
      );
    }

    if (user.status === 'SUSPENDED') {
      throw new BadRequestException('User is already suspended');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { status: 'SUSPENDED' },
      include: {
        items: true,
      },
    });

    return this.toUserResponseDto(updatedUser, updatedUser.items?.length || 0);
  }

  /**
   * Unsuspend a user
   */
  async unsuspendUser(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (user.deletedAt) {
      throw new BadRequestException(
        'Cannot unsuspend a deleted user. Restore user first.',
      );
    }

    if (user.status === 'ACTIVE') {
      throw new BadRequestException('User is already active');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { status: 'ACTIVE' },
      include: {
        items: true,
      },
    });

    return this.toUserResponseDto(updatedUser, updatedUser.items?.length || 0);
  }

  /**
   * Soft delete a user (sets deletedAt timestamp but keeps all data)
   */
  async deleteUser(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (user.deletedAt) {
      throw new BadRequestException('User is already deleted');
    }

    const deletedUser = await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
      include: {
        items: true,
      },
    });

    return this.toUserResponseDto(deletedUser, deletedUser.items?.length || 0);
  }

  /**
   * Restore a soft-deleted user
   */
  async restoreUser(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (!user.deletedAt) {
      throw new BadRequestException('User is not deleted');
    }

    const restoredUser = await this.prisma.user.update({
      where: { id },
      data: { deletedAt: null },
      include: {
        items: true,
      },
    });

    return this.toUserResponseDto(restoredUser, restoredUser.items?.length || 0);
  }

  /**
   * Get user statistics for dashboard
   * Only includes non-deleted users in statistics
   */
  async getUserStatistics(): Promise<UserStatisticsDto> {
    // Get all user counts
    // Total = active + suspended (not including deleted)
    const total = await this.prisma.user.count({
      where: { deletedAt: null },
    });

    const active = await this.prisma.user.count({
      where: { status: 'ACTIVE', deletedAt: null },
    });

    const suspended = await this.prisma.user.count({
      where: { status: 'SUSPENDED', deletedAt: null },
    });

    const deleted = await this.prisma.user.count({
      where: { deletedAt: { not: null } },
    });

    // Get total announcements (items) from active users only
    const itemsResult = await this.prisma.item.count({
      where: {
        owner: { status: 'ACTIVE', deletedAt: null },
      },
    });
    const totalAnnouncements = itemsResult;

    // Get total points from active users only
    const pointsResult = await this.prisma.user.aggregate({
      where: { status: 'ACTIVE', deletedAt: null },
      _sum: { points: true },
    });
    const totalPoints = pointsResult._sum?.points || 0;

    // Get new users this month (non-deleted only)
    const thisMonthStart = new Date();
    thisMonthStart.setDate(1);
    thisMonthStart.setHours(0, 0, 0, 0);

    const newUsersThisMonth = await this.prisma.user.count({
      where: {
        createdAt: { gte: thisMonthStart },
        status: 'ACTIVE',
        deletedAt: null,
      },
    });

    // Calculate activity rate (users with activity in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activeUsersWithActivity = await this.prisma.user.count({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        OR: [
          { items: { some: { createdAt: { gte: thirtyDaysAgo } } } },
          { receivedTx: { some: { createdAt: { gte: thirtyDaysAgo } } } },
        ],
      },
    });

    const activityRate =
      active > 0 ? (activeUsersWithActivity / active) * 100 : 0;

    // Get top 5 contributors (non-deleted active users)
    const topContributorUsers = await this.prisma.user.findMany({
      where: { status: 'ACTIVE', deletedAt: null },
      include: {
        items: true,
      },
      orderBy: { items: { _count: 'desc' } },
      take: 5,
    });

    const topContributors = topContributorUsers.map((user) => ({
      id: user.id,
      name: user.displayName || user.email,
      announcements: user.items.length,
    }));

    return {
      total,
      active,
      suspended,
      deleted,
      announcements: totalAnnouncements,
      totalPoints,
      newUsersThisMonth,
      activityRate: Math.round(activityRate * 100) / 100,
      topContributors,
    };
  }

  /**
   * Calculate user level based on points
   */
  private calculateLevel(points: number): string {
    if (points >= 5000) return 'Diamond';
    if (points >= 4000) return 'Platinum';
    if (points >= 3000) return 'Gold';
    if (points >= 2000) return 'Silver';
    if (points >= 1000) return 'Bronze';
    if (points >= 500) return 'Iron';
    return 'Copper';
  }

  /**
   * Count badges from the badges JSON array (array of badge names)
   * @param badges - Array of badge names stored as Json
   * @returns Number of badges the user has earned
   */
  private countBadges(badges: any): number {
    if (!badges) return 0;
    if (Array.isArray(badges)) return badges.length;
    if (typeof badges === 'string') {
      try {
        const parsed = JSON.parse(badges);
        return Array.isArray(parsed) ? parsed.length : 0;
      } catch {
        return 0;
      }
    }
    return 0;
  }

  /**
   * Get leaderboard with top users by points
   * @param limit - Number of top users to return (default 100, max 1000)
   */
  async getLeaderboard(limit: number = 100): Promise<LeaderboardEntryDto[]> {
    // Validate limit
    const validLimit = Math.min(Math.max(limit, 1), 1000);

    // Get top users by points, excluding deleted users and admins
    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        role: 'USER',
      },
      select: {
        displayName: true,
        email: true,
        points: true,
        badges: true,
      },
      orderBy: {
        points: 'desc',
      },
      take: validLimit,
    });

    // Create leaderboard entries with rank
    const entries: LeaderboardEntryDto[] = users.map((user, index) => ({
      rank: index + 1,
      userName: user.displayName || user.email || 'Anonymous',
      points: user.points,
      badges: this.countBadges(user.badges),
      level: this.calculateLevel(user.points),
    }));

    return entries;
  }
}
