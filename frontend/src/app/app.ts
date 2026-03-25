import { Component, signal, computed } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NavBar } from './components/nav-bar/nav-bar';
import { AdminNavBar } from './components/admin-nav-bar/admin-nav-bar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, NavBar, AdminNavBar],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('frontend');
  isAdminRoute = signal(false);

  constructor(private router: Router) {
    this.router.events.subscribe(() => {
      const currentRoute = this.router.url;
      this.isAdminRoute.set(currentRoute.startsWith('/admin'));
    });
  }
}

