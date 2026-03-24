import { Controller, Get, Query } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { LeaderboardEntryDto } from '../user/dto/leaderboard.dto';

@Controller('api/leaderboard')
export class LeaderboardController {
  constructor(private readonly userService: UserService) {}

  /**
   * GET /api/leaderboard
   * Get leaderboard with top users by points
   * Query params:
   * - limit: number (default: 100, max: 1000)
   *
   * Note: Excludes admin users and soft-deleted users
   *
   * Response: Direct array
   * [
   *   {
   *     "rank": 1,
   *     "userName": "Ahmed Hassan",
   *     "points": 5420,
   *     "badges": 12,
   *     "level": "Diamond"
   *   },
   *   {
   *     "rank": 2,
   *     "userName": "Fatima Al-Rashid",
   *     "points": 4890,
   *     "badges": 10,
   *     "level": "Platinum"
   *   }
   * ]
   */
  @Get()
  async getLeaderboard(
    @Query('limit') limit: string = '100',
  ): Promise<LeaderboardEntryDto[]> {
    const parsedLimit = Math.min(parseInt(limit) || 100, 1000);
    return this.userService.getLeaderboard(parsedLimit);
  }
}
