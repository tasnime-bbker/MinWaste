import {
  Controller,
  Get,
  Put,
  Delete,
  Param,
  Query,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UserResponseDto } from './dto/user-response.dto';
import { UserStatisticsDto } from './dto/user-statistics.dto';
import { PaginatedUsersDto } from './dto/paginated-users.dto';

@Controller('api/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * GET /api/users
   * Get all users with filtering and pagination
   * Query params:
   * - page: number (default: 1)
   * - pageSize: number (default: 10)
   * - status: 'ACTIVE' | 'SUSPENDED' | 'all'
   * - role: 'USER' | 'ADMIN' | 'all'
   * - search: string (searches email and displayName)
   * - includeDeleted: boolean (default: false - only show active/suspended)
   */
  @Get()
  async getAllUsers(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Query('status') status?: string,
    @Query('role') role?: string,
    @Query('search') search?: string,
    @Query('includeDeleted') includeDeleted: string = 'false',
  ): Promise<PaginatedUsersDto> {
    const excludeDeleted = includeDeleted !== 'true';
    return this.userService.getAllUsers(
      parseInt(page),
      parseInt(pageSize),
      status,
      role,
      search,
      excludeDeleted,
    );
  }

  /**
   * GET /api/users/statistics
   * Get user statistics for dashboard
   * Note: Must be before /:id route to avoid route conflict
   */
  @Get('statistics')
  async getUserStatistics(): Promise<UserStatisticsDto> {
    return this.userService.getUserStatistics();
  }

  /**
   * GET /api/users/:id
   * Get single user by ID
   */
  @Get(':id')
  async getUserById(@Param('id') id: string): Promise<UserResponseDto> {
    return this.userService.getUserById(id);
  }

  /**
   * PUT /api/users/:id/suspend
   * Suspend user
   */
  @Put(':id/suspend')
  @HttpCode(HttpStatus.OK)
  async suspendUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.userService.suspendUser(id);
  }

  /**
   * PUT /api/users/:id/unsuspend
   * Unsuspend user
   */
  @Put(':id/unsuspend')
  @HttpCode(HttpStatus.OK)
  async unsuspendUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.userService.unsuspendUser(id);
  }

  /**
   * DELETE /api/users/:id
   * Soft delete user (sets deletedAt timestamp)
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.userService.deleteUser(id);
  }

  /**
   * PUT /api/users/:id/restore
   * Restore a soft-deleted user
   */
  @Put(':id/restore')
  @HttpCode(HttpStatus.OK)
  async restoreUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.userService.restoreUser(id);
  }
}
