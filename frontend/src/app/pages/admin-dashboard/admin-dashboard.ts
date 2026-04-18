import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminUserService } from '../../services/admin-user.service';
import { LoggerService } from '../../services/logger.service';
import { FirebaseAuthService } from '../../core/auth/firebase-auth.service';
import { firstValueFrom } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { filter, take } from 'rxjs/operators';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss'
})
export class AdminDashboard implements OnInit, OnDestroy {
  totalUsers = 0;
  activeUsers = 0;
  suspendedUsers = 0;
  totalAnnouncements = 0;
  recentActivity: any[] = [];
  isLoading = true;
  loadWarning: string | null = null;
  private autoRetryCount = 0;
  private readonly maxAutoRetries = 3;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private adminUserService: AdminUserService,
    private logger: LoggerService,
    private auth: FirebaseAuthService,
  ) {}

  ngOnInit(): void {
    void this.initializeDashboard();
  }

  ngOnDestroy(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private async initializeDashboard(): Promise<void> {
    try {
      // Wait until a Firebase user exists
      await firstValueFrom(
        this.auth.user$.pipe(
          filter((user) => !!user),
          take(1),
          timeout(8000),
        ),
      );

      // Force fresh token BEFORE API call
      await this.auth.getValidIdToken(true);

      this.loadDashboardData();
    } catch {
      this.loadWarning = 'Authentication not ready';
      this.isLoading = false;
    }
  }

  private applyStats(stats: any): void {
    this.totalUsers = Number(stats?.total ?? stats?.totalUsers ?? 0);
    this.activeUsers = Number(stats?.active ?? stats?.activeUsers ?? 0);
    this.suspendedUsers = Number(stats?.suspended ?? stats?.suspendedUsers ?? 0);
    this.totalAnnouncements = Number(
      stats?.announcements ?? stats?.totalAnnouncements ?? 0,
    );
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.loadWarning = null;

    this.adminUserService.getUsersStats().pipe(timeout(10000)).subscribe({
      next: (stats: any) => {
        this.applyStats(stats);
        this.autoRetryCount = 0;
        this.isLoading = false;
      },
      error: (err: any) => {
        this.logger.logApiError('Error loading dashboard data', err);
        // Retry once after a forced token refresh (covers first-load auth timing issues).
        this.auth.getValidIdToken()
          .then(() => this.adminUserService.getUsersStats().pipe(timeout(10000)).subscribe({
            next: (stats: any) => {
              this.applyStats(stats);
              this.autoRetryCount = 0;
              this.isLoading = false;
            },
            error: () => {
              this.scheduleAutoRetry();
              this.loadFallbackStats();
            },
          }))
          .catch(() => {
            this.scheduleAutoRetry();
            this.loadFallbackStats();
          });
      }
    });
  }

  private scheduleAutoRetry(): void {
    if (this.autoRetryCount >= this.maxAutoRetries) {
      return;
    }

    this.autoRetryCount += 1;
    this.loadWarning = `Waiting for authenticated session... retrying (${this.autoRetryCount}/${this.maxAutoRetries})`;

    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
    }

    this.retryTimer = setTimeout(() => {
      void this.initializeDashboard();
    }, 1200 * this.autoRetryCount);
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
