import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Profile } from './models/profile.model';
import { PreferencesInput } from './dto/preferences.input';
import { UserPreferences } from './models/user-preferences.model';
import { PrivacyInput } from './dto/privacy.input';
import { Transaction } from './models/transaction.model';
import { BadgeProgress } from './models/badge-progress.model';
import { GamificationService } from '../gamification/gamification.service';

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  async getProfile(userId: string): Promise<Profile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        user_profiles: true,
        user_preferences: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userPrefs = await this.prisma.userPreference.findUnique({
      where: { user_id: userId },
    });

    const profile: Profile = {
      id: user.id,
      displayName: user.display_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      points: user.points,
      trustScore: user.trust_score,
      createdAt: user.created_at,
      profile: user.user_profiles
        ? {
            userId: user.user_profiles.user_id,
            avatarUrl: user.user_profiles.avatar_url,
            bio: user.user_profiles.bio,
            city: user.user_profiles.city,
            governorate: user.user_profiles.governorate,
          }
        : null,
      preferences: userPrefs ? this.toGql(userPrefs) : null,
    };
    return profile;
  }

  async updatePreferences(
    userId: string,
    input: PreferencesInput,
  ): Promise<UserPreferences> {
    const current = await this.prisma.userPreference.findUnique({
      where: { user_id: userId },
    });

    const data = {
      notif_push_enabled: input.push,
      notif_email_enabled: input.email,
      notif_inapp_enabled: input.inApp,
      notif_messages: input.messages,
      notif_badges: input.badges,
      notif_reservation_updates: input.reservationUpdates,
    };

    if (current) {
      await this.prisma.userPreference.update({
        where: { user_id: userId },
        data,
      });
    } else {
      await this.prisma.userPreference.create({
        data: {
          user_id: userId,
          ...data,
        },
      });
    }
    const updated = await this.prisma.userPreference.findUnique({
      where: { user_id: userId },
    });
    return this.toGql(updated);
  }

  async updatePrivacy(
    userId: string,
    input: PrivacyInput,
  ): Promise<UserPreferences> {
    const current = await this.prisma.userPreference.findUnique({
      where: { user_id: userId },
    });

    const data = {
      profile_visibility: input.profileVisibility,
      show_phone: input.showPhone,
      show_history: input.showHistory,
      show_badges: input.showBadges,
      show_exact_location: input.showExactLocation,
    };

    if (current) {
      await this.prisma.userPreference.update({
        where: { user_id: userId },
        data,
      });
    } else {
      await this.prisma.userPreference.create({
        data: {
          user_id: userId,
          ...data,
        },
      });
    }
    const updated = await this.prisma.userPreference.findUnique({
      where: { user_id: userId },
    });
    return this.toGql(updated);
  }

  async getTransactions(
    userId: string,
    limit: number,
    offset: number,
  ): Promise<Transaction[]> {
    const txs = await this.prisma.transaction.findMany({
      where: {
        OR: [{ owner_id: userId }, { receiver_id: userId }],
      },
      orderBy: { created_at: 'desc' },
      take: limit,
      skip: offset,
    });
    return txs.map(this.toGqlTransaction);
  }

  async getBadges(userId: string): Promise<BadgeProgress[]> {
    const userBadges = await this.prisma.userBadge.findMany({
      where: { user_id: userId },
      include: {
        badge: true,
      },
    });

    const allBadges = await this.prisma.badge.findMany();

    const dbUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { user_profiles: true },
    });

    if (!dbUser) {
      throw new NotFoundException('User not found');
    }

    const user = { ...dbUser, profile: dbUser.user_profiles };

    return allBadges.map((b) => {
      const progress = this.gamification.getBadgeProgress(
        b.code,
        user,
        userBadges,
      );
      const earned = userBadges.find((ub) => ub.badge_id === b.id);
      return {
        code: b.code,
        name: b.name,
        description: b.description,
        progressPercent: Math.min(100, Math.round(progress.progress * 100)),
        unlocked: !!earned,
        earnedAt: earned ? earned.earned_at : null,
      };
    });
  }

  async checkNewBadges(userId: string): Promise<void> {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { user_profiles: true },
    });

    if (!dbUser) {
      throw new NotFoundException('User not found');
    }
    const user = { ...dbUser, profile: dbUser.user_profiles };

    const newBadges = await this.gamification.checkAndAwardBadges(
      user,
      'all',
    );
    if (newBadges.length > 0) {
      await this.prisma.userBadge.createMany({
        data: newBadges.map((b) => ({
          user_id: userId,
          badge_id: b.id,
        })),
      });
      await this.prisma.event.createMany({
        data: newBadges.map((b) => ({
          user_id: userId,
          type: 'BADGE_EARNED',
          meta: { badge_code: b.code, badge_name: b.name } as any,
        })),
      });
    }
  }

  private toGql(prefs: any): UserPreferences {
    return {
      push: prefs.notif_push_enabled,
      email: prefs.notif_email_enabled,
      inApp: prefs.notif_inapp_enabled,
      messages: prefs.notif_messages,
      badges: prefs.notif_badges,
      reservationUpdates: prefs.notif_reservation_updates,
      profileVisibility: prefs.profile_visibility,
      showPhone: prefs.show_phone,
      showHistory: prefs.show_history,
      showBadges: prefs.show_badges,
      showExactLocation: prefs.show_exact_location,
    };
  }

  private toGqlTransaction(tx: any): Transaction {
    return {
      id: tx.id,
      itemId: tx.item_id,
      ownerId: tx.owner_id,
      receiverId: tx.receiver_id,
      quantity: tx.quantity,
      status: tx.status,
      createdAt: tx.created_at,
      updatedAt: tx.updated_at,
    };
  }
}
