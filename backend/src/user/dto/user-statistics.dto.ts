export class TopContributorDto {
  id: string;
  name: string;
  announcements: number;
}

export class UserStatisticsDto {
  total: number; // Total users (active + suspended)
  active: number; // Active users
  suspended: number; // Suspended users
  deleted: number; // Soft deleted users

  announcements: number; // Total announcements from active users
  totalPoints: number; // Total gamification points

  newUsersThisMonth: number; // Trend data
  activityRate: number; // % of active users who logged in this month

  topContributors: TopContributorDto[]; // Top 5 users by announcements
}
