import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-admin-nav-bar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './admin-nav-bar.html',
  styleUrl: './admin-nav-bar.scss',
})
export class AdminNavBar {
  userMenuOpen = signal(false);
  sidebarOpen = signal(false);

  adminNavItems = [
    { label: 'Dashboard', route: '/admin', icon: '📊' },
    { label: 'Users', route: '/admin/users', icon: '👥' },
    { label: 'Announcements', route: '/admin/announcements', icon: '📢' },
    { label: 'Gamification', route: '/admin/gamification', icon: '🎮' },
    { label: 'Ecology', route: '/admin/ecology', icon: '🌍' }
  ];

  toggleUserMenu() {
    this.userMenuOpen.set(!this.userMenuOpen());
  }

  toggleSidebar() {
    this.sidebarOpen.set(!this.sidebarOpen());
  }

  backToApp() {
    // Navigate back to main app
    window.location.href = '/';
  }
}
