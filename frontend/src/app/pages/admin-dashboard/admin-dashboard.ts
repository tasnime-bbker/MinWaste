import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subject, timer } from 'rxjs';
import {
  filter,
  switchMap,
  take,
  takeUntil,
  timeout,
  catchError,
  finalize,
} from 'rxjs/operators';

import { AdminUserService } from '../../services/admin-user.service';
import { LoggerService } from '../../services/logger.service';
import { FirebaseAuthService } from '../../core/auth/firebase-auth.service';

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

  private destroy$ = new Subject<void>();

  private autoRetryCount = 0;
  private readonly maxAutoRetries = 3;
  private statsRequestInFlight = false;
  private bootstrapKickTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private adminUserService: AdminUserService,
    private logger: LoggerService,
    private auth: FirebaseAuthService,
    private readonly cdr: ChangeDetectorRef,
    private readonly ngZone: NgZone,
  ) {}

  // ============================
  // INIT
  // ============================

  ngOnInit(): void {
    this.waitForAuthentication();

    // Mimics the user-interaction "kick" that used to unblock stats rendering.
    this.bootstrapKickTimer = setTimeout(() => {
      if (this.isLoading && !this.statsRequestInFlight) {
        this.waitForAuthentication();
      }
      this.refreshUi();
    }, 250);
  }

  ngOnDestroy(): void {
    if (this.bootstrapKickTimer) {
      clearTimeout(this.bootstrapKickTimer);
      this.bootstrapKickTimer = null;
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  private refreshUi(): void {
    this.ngZone.run(() => {
      this.cdr.detectChanges();
    });
  }

  /**
   * Wait safely for Firebase auth
   */
  private waitForAuthentication(): void {
    this.isLoading = true;
    this.loadWarning = null;

    this.auth.user$
      .pipe(
        filter(Boolean),
        take(1),
        switchMap(() => this.auth.getValidIdToken(true)),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => this.loadDashboardData(),
        error: () => {
          this.scheduleAutoRetry('Authentication not ready');
          this.refreshUi();
        }
      });
  }

  // ============================
  // LOAD DASHBOARD
  // ============================

  private loadDashboardData(): void {
    if (this.statsRequestInFlight) {
      // Prevent overlapping stats requests
      return;
    }

    this.statsRequestInFlight = true;
    this.isLoading = true;
    this.loadWarning = null;

    this.adminUserService.getUsersStats()
      .pipe(
        timeout(10000),
        takeUntil(this.destroy$),
        finalize(() => {
          this.statsRequestInFlight = false;
        }),
        catchError(err => {
          this.logger.logApiError('Stats API failed', err);
          throw err;
        })
      )
      .subscribe({
        next: (stats: any) => {
          this.applyStats(stats);
          this.autoRetryCount = 0;
          this.isLoading = false;
          this.refreshUi();
        },
        error: () => this.retryWithTokenRefresh()
      });
  }

  // ============================
  // RETRY AFTER TOKEN REFRESH
  // ============================

  private retryWithTokenRefresh(): void {
    this.auth.getValidIdToken(true)
      .then(() => {
        this.adminUserService.getUsersStats()
          .pipe(
            timeout(10000),
            takeUntil(this.destroy$)
          )
          .subscribe({
            next: (stats: any) => {
              this.applyStats(stats);
              this.autoRetryCount = 0;
              this.isLoading = false;
              this.refreshUi();
            },
            error: () => {
              this.loadFallbackStats();
              this.scheduleAutoRetry('Session syncing...');
              this.refreshUi();
            }
          });
      })
      .catch(() => {
        this.loadFallbackStats();
        this.scheduleAutoRetry('Session syncing...');
        this.refreshUi();
      });
  }

  // ============================
  // APPLY STATS
  // ============================

  private applyStats(stats: any): void {
    const payload = stats?.data ?? stats ?? {};

    this.totalUsers = Number(payload?.total ?? payload?.totalUsers ?? 0);
    this.activeUsers = Number(payload?.active ?? payload?.activeUsers ?? 0);
    this.suspendedUsers = Number(payload?.suspended ?? payload?.suspendedUsers ?? 0);
    this.totalAnnouncements = Number(
      payload?.announcements ??
      payload?.totalAnnouncements ??
      payload?.totalAnnouncement ??
      0,
    );
  }

  // ============================
  // FALLBACK DATA
  // ============================

  private loadFallbackStats(): void {
    this.adminUserService.getAllUsers()
      .pipe(
        timeout(10000),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (users) => {
          this.totalUsers = users.length;
          this.activeUsers = users.filter(u => u.status === 'active').length;
          this.suspendedUsers = users.filter(u => u.status === 'suspended').length;

          this.totalAnnouncements = users.reduce(
            (sum, u) => sum + Number(u.announcements ?? 0),
            0
          );

          this.loadWarning =
            'Live stats unavailable — showing fallback data.';
          this.isLoading = false;
          this.refreshUi();
        },
        error: (err) => {
          this.logger.logApiError(
            'Fallback dashboard failed',
            err
          );

          this.loadWarning =
            'Unable to load dashboard statistics.';
          this.isLoading = false;
          this.refreshUi();
        }
      });
  }

  // ============================
  // AUTO RETRY SYSTEM
  // ============================

  private scheduleAutoRetry(reason: string): void {
    if (this.autoRetryCount >= this.maxAutoRetries) {
      this.loadWarning = 'Dashboard failed to initialize.';
      this.isLoading = false;
      this.refreshUi();
      return;
    }

    this.autoRetryCount++;

    this.loadWarning =
      `${reason} — retrying (${this.autoRetryCount}/${this.maxAutoRetries})`;
    this.refreshUi();

    timer(1200 * this.autoRetryCount)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.waitForAuthentication());
  }

}