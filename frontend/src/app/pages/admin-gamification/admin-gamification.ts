import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  pointsRequired: number;
  usersEarned: number;
}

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
    usersEarned: 234
  },
  {
    id: '2',
    name: 'Environmental Hero',
    description: 'Complete 10 exchanges',
    icon: '🌍',
    pointsRequired: 50,
    usersEarned: 89
  },
  {
    id: '3',
    name: 'Trusted User',
    description: 'Receive 5 positive reviews',
    icon: '⭐',
    pointsRequired: 100,
    usersEarned: 45
  },
  {
    id: '4',
    name: 'Power Seller',
    description: 'Sell 50 items',
    icon: '💪',
    pointsRequired: 200,
    usersEarned: 12
  },
  {
    id: '5',
    name: 'Green Warrior',
    description: 'Complete 50 exchanges',
    icon: '♻️',
    pointsRequired: 300,
    usersEarned: 8
  },
  {
    id: '6',
    name: 'Community Champion',
    description: 'Help 10 other users',
    icon: '🏆',
    pointsRequired: 150,
    usersEarned: 31
  },
  {
    id: '7',
    name: 'Quick Seller',
    description: 'Sell item within 24 hours of posting',
    icon: '⚡',
    pointsRequired: 25,
    usersEarned: 156
  },
  {
    id: '8',
    name: 'Sustainability Master',
    description: 'Complete 100 exchanges',
    icon: '👑',
    pointsRequired: 500,
    usersEarned: 2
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
  imports: [CommonModule, FormsModule],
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

  ngOnInit(): void {
    this.loadGamificationData();
  }

  loadGamificationData(): void {
    this.isLoading.set(true);
    // Simulating API calls with mock data
    of({}).pipe(delay(700)).subscribe(() => {
      this.badges.set([...MOCK_BADGES]);
      this.leaderboard.set([...MOCK_LEADERBOARD]);
      
      // Calculate stats
      const totalPoints = MOCK_LEADERBOARD.reduce((sum, u) => sum + u.points, 0);
      const avgPoints = Math.round(totalPoints / MOCK_LEADERBOARD.length);
      
      this.totalPoints.set(totalPoints);
      this.averagePoints.set(avgPoints);
      this.isLoading.set(false);
    });
  }

  setTab(tab: 'overview' | 'badges' | 'leaderboard'): void {
    this.activeTab.set(tab);
  }

  deleteBadge(id: string): void {
    this.badges.set(this.badges().filter(b => b.id !== id));
  }

  editBadge(id: string): void {
    // This would open a modal for editing
    console.log('Edit badge:', id);
    alert('Edit mode for badge: ' + id);
  }
}
