import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CreateBadgeFormComponent } from '../../components/create-badge-form/create-badge-form';
import { EditBadgeFormComponent } from '../../components/edit-badge-form/edit-badge-form';
import { DeleteConfirmationDialogComponent } from '../../components/delete-confirmation-dialog/delete-confirmation-dialog';
import { BadgeAdminService, Badge } from '../../services/badge-admin.service';

interface Leaderboard {
  rank: number;
  userName: string;
  points: number;
  badges: number;
  level: string;
}

// Mock data
const MOCK_BADGES: Badge[] = [
  {
    id: '1',
    name: 'First Sale',
    description: 'Make your first successful sale',
    icon: '🎯',
    pointsRequired: 10,
    usersEarned: 234,
    createdAt: new Date('2024-01-15')
  },
  {
    id: '2',
    name: 'Environmental Hero',
    description: 'Complete 10 exchanges',
    icon: '🌍',
    pointsRequired: 50,
    usersEarned: 89,
    createdAt: new Date('2024-01-20')
  },
  {
    id: '3',
    name: 'Trusted User',
    description: 'Receive 5 positive reviews',
    icon: '⭐',
    pointsRequired: 100,
    usersEarned: 45,
    createdAt: new Date('2024-02-01')
  },
  {
    id: '4',
    name: 'Power Seller',
    description: 'Sell 50 items',
    icon: '💪',
    pointsRequired: 200,
    usersEarned: 12,
    createdAt: new Date('2024-02-10')
  },
  {
    id: '5',
    name: 'Green Warrior',
    description: 'Complete 50 exchanges',
    icon: '♻️',
    pointsRequired: 300,
    usersEarned: 8,
    createdAt: new Date('2024-02-15')
  },
  {
    id: '6',
    name: 'Community Champion',
    description: 'Help 10 other users',
    icon: '🏆',
    pointsRequired: 150,
    usersEarned: 31,
    createdAt: new Date('2024-02-20')
  },
  {
    id: '7',
    name: 'Quick Seller',
    description: 'Sell item within 24 hours of posting',
    icon: '⚡',
    pointsRequired: 25,
    usersEarned: 156,
    createdAt: new Date('2024-03-01')
  },
  {
    id: '8',
    name: 'Sustainability Master',
    description: 'Complete 100 exchanges',
    icon: '👑',
    pointsRequired: 500,
    usersEarned: 2,
    createdAt: new Date('2024-03-05')
  }
];

const MOCK_LEADERBOARD: Leaderboard[] = [
  { rank: 1, userName: 'Ahmed Hassan', points: 5420, badges: 12, level: 'Diamond' },
  { rank: 2, userName: 'Fatima Al-Rashid', points: 4890, badges: 10, level: 'Platinum' },
  { rank: 3, userName: 'Karim Mohammed', points: 4530, badges: 9, level: 'Gold' },
  { rank: 4, userName: 'Yasmin Al-Khaleej', points: 4120, badges: 8, level: 'Silver' },
  { rank: 5, userName: 'Hassan Ibrahim', points: 3950, badges: 7, level: 'Silver' },
  { rank: 6, userName: 'Noor Al-Mansouri', points: 3720, badges: 6, level: 'Bronze' },
  { rank: 7, userName: 'Layla Al-Zahrani', points: 3120, badges: 5, level: 'Bronze' },
  { rank: 8, userName: 'Samir Al-Farah', points: 2890, badges: 4, level: 'Bronze' },
  { rank: 9, userName: 'Amira Al-Noor', points: 2340, badges: 3, level: 'Beginner' },
  { rank: 10, userName: 'Tarek Al-Suwaidi', points: 1890, badges: 2, level: 'Beginner' }
];

@Component({
  selector: 'app-admin-gamification',
  standalone: true,
  imports: [CommonModule, FormsModule, CreateBadgeFormComponent, EditBadgeFormComponent, DeleteConfirmationDialogComponent],
  templateUrl: './admin-gamification.html',
  styleUrl: './admin-gamification.scss'
})
export class AdminGamification implements OnInit {
  badges = signal<Badge[]>([...MOCK_BADGES]);
  leaderboard = signal<Leaderboard[]>([...MOCK_LEADERBOARD]);
  isLoading = signal(true);
  totalPoints = signal(0);
  averagePoints = signal(0);
  activeTab = signal<'overview' | 'badges' | 'leaderboard'>('overview');
  showCreateBadgeForm = signal(false);
  showEditBadgeForm = signal(false);
  selectedBadgeForEdit = signal<Badge | null>(null);
  showDeleteConfirmation = signal(false);
  badgeToDelete = signal<Badge | null>(null);

  constructor(private badgeService: BadgeAdminService) {}

  ngOnInit(): void {
    this.loadGamificationData();
  }

  loadGamificationData(): void {
    this.isLoading.set(true);
    
    // Fetch badges from backend
    this.badgeService.getAllBadges().subscribe({
      next: (badges) => {
        this.badges.set(badges);
        this.loadLeaderboardData();
      },
      error: (error) => {
        console.error('Failed to load badges:', error);
        // Fallback to mock data on error
        this.badges.set([...MOCK_BADGES]);
        this.isLoading.set(false);
      }
    });
  }

  loadLeaderboardData(): void {
    // Simulating leaderboard API call with mock data
    // TODO: Replace with actual backend call when available
    this.leaderboard.set([...MOCK_LEADERBOARD]);
    
    // Calculate stats
    const totalPoints = MOCK_LEADERBOARD.reduce((sum, u) => sum + u.points, 0);
    const avgPoints = Math.round(totalPoints / MOCK_LEADERBOARD.length);
    
    this.totalPoints.set(totalPoints);
    this.averagePoints.set(avgPoints);
    this.isLoading.set(false);
  }

  setTab(tab: 'overview' | 'badges' | 'leaderboard'): void {
    this.activeTab.set(tab);
  
  }

  deleteBadge(id: string): void {
    const badge = this.badges().find(b => b.id === id);
    if (badge) {
      this.badgeToDelete.set(badge);
      this.showDeleteConfirmation.set(true);
    }
  }

  onDeleteConfirmed(): void {
    const badge = this.badgeToDelete();
    if (badge) {
      this.badgeService.deleteBadge(badge.id).subscribe({
        next: () => {
          this.badges.set(this.badges().filter(b => b.id !== badge.id));
          this.showDeleteConfirmation.set(false);
          this.badgeToDelete.set(null);
        },
        error: (error) => {
          console.error('Failed to delete badge:', error);
          alert('Failed to delete badge');
          this.showDeleteConfirmation.set(false);
          this.badgeToDelete.set(null);
        }
      });
    }
  }

  onDeleteCancelled(): void {
    this.showDeleteConfirmation.set(false);
    this.badgeToDelete.set(null);
  }

  editBadge(id: string): void {
    const badge = this.badges().find(b => b.id === id);
    if (badge) {
      this.selectedBadgeForEdit.set(badge);
      this.showEditBadgeForm.set(true);
    }
  }

  openCreateBadgeForm(): void {
    this.showCreateBadgeForm.set(true);
  }

  closeCreateBadgeForm(): void {
    this.showCreateBadgeForm.set(false);
  }

  onBadgeCreated(): void {
    this.loadGamificationData();
  }

  closeEditBadgeForm(): void {
    this.showEditBadgeForm.set(false);
    this.selectedBadgeForEdit.set(null);
  }

  onBadgeUpdated(): void {
    this.loadGamificationData();
  }
}
