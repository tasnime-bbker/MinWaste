import { Badge } from '../../common/badge';

export class BadgeResponseDto {
  id: string;
  name: string;
  description: string;
  icon: string;
  pointsRequired: number;
  usersEarned: number;
  createdAt: Date;

  static fromEntity(badge: Badge): BadgeResponseDto {
    return {
      id: badge.id,
      name: badge.name,
      description: badge.description,
      icon: badge.icon,
      pointsRequired: badge.pointsRequired,
      usersEarned: badge.usersEarned,
      createdAt: badge.createdAt,
    };
  }

  static fromEntities(badges: Badge[]): BadgeResponseDto[] {
    return badges.map((badge) => BadgeResponseDto.fromEntity(badge));
  }
}
