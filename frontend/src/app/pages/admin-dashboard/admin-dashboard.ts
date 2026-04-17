import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminUserService } from '../../services/admin-user.service';
import { LoggerService } from '../../services/logger.service';
import { timeout } from 'rxjs/operators';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss'
})
export class AdminDashboard implements OnInit {
  totalUsers = 0;
  activeUsers = 0;
  suspendedUsers = 0;
  totalAnnouncements = 0;
  recentActivity: any[] = [];
  isLoading = true;
  loadWarning: string | null = null;

  constructor(
    private adminUserService: AdminUserService,
    private logger: LoggerService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.loadWarning = null;

    this.adminUserService.getUsersStats().pipe(timeout(10000)).subscribe({
      next: (stats: any) => {
        this.totalUsers = stats.total || 0;
        this.activeUsers = stats.active || 0;
        this.suspendedUsers = stats.suspended || 0;
        this.totalAnnouncements = stats.announcements || 0;
        this.isLoading = false;
      },
      error: (err: any) => {
        this.logger.logApiError('Error loading dashboard data', err);
        this.loadFallbackStats();
      }
    });
  }

  private loadFallbackStats(): void {
    this.adminUserService.getAllUsers().pipe(timeout(10000)).subscribe({
      next: (users) => {
        this.totalUsers = users.length;
        this.activeUsers = users.filter((u) => u.status === 'active').length;
        this.suspendedUsers = users.filter((u) => u.status === 'suspended').length;
        this.totalAnnouncements = users.reduce(
          (sum, u) => sum + Number(u.announcements ?? 0),
          0,
        );
        this.loadWarning = 'Some live stats are unavailable right now. Showing fallback data.';
        this.isLoading = false;
      },
      error: (fallbackErr: any) => {
        this.logger.logApiError('Error loading fallback dashboard data', fallbackErr);
        this.loadWarning = 'Unable to load dashboard stats at the moment.';
        this.isLoading = false;
      },
    });
  }
}
