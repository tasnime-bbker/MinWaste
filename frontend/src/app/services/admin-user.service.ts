import { Injectable } from '@angular/core';
import { LoggerService } from './logger.service';
import { HttpClient } from '@angular/common/http';
import { signal, computed } from '@angular/core';
import { Observable } from 'rxjs';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  joinDate: Date;
  status: 'active' | 'suspended';
  role: 'user' | 'admin';
  announcements?: number;
  points?: number;
  deletedAt?: Date;
}

// Mock data
const MOCK_USERS: User[] = [
  {
    id: '1',
    name: 'Ahmed Hassan',
    email: 'ahmed.hassan@example.com',
    phone: '+1 234 567 8901',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 12,
    points: 5420
  },
  {
    id: '2',
    name: 'Fatima Al-Rashid',
    email: 'fatima.rashid@example.com',
    phone: '+1 234 567 8902',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 8,
    points: 4890
  },
  {
    id: '3',
    name: 'Karim Mohammed',
    email: 'karim.mohammed@example.com',
    phone: '+1 234 567 8903',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 15,
    points: 4530
  },
  {
    id: '4',
    name: 'Amira Al-Noor',
    email: 'amira.noor@example.com',
    phone: '+1 234 567 8904',
    joinDate: new Date('2026-03-22'),
    status: 'suspended',
    role: 'user',
    announcements: 5,
    points: 2340
  },
  {
    id: '5',
    name: 'Hassan Ibrahim',
    email: 'hassan.ibrahim@example.com',
    phone: '+1 234 567 8905',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 9,
    points: 3950
  },
  {
    id: '6',
    name: 'Noor Al-Mansouri',
    email: 'noor.mansouri@example.com',
    phone: '+1 234 567 8906',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 11,
    points: 4220
  },
  {
    id: '7',
    name: 'Samir Al-Farah',
    email: 'samir.farah@example.com',
    phone: '+1 234 567 8907',
    joinDate: new Date('2026-03-22'),
    status: 'suspended',
    role: 'user',
    announcements: 3,
    points: 890
  },
  {
    id: '8',
    name: 'Layla Al-Zahrani',
    email: 'layla.zahrani@example.com',
    phone: '+1 234 567 8908',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 7,
    points: 3120
  },
  {
    id: '9',
    name: 'Tarek Al-Suwaidi',
    email: 'tarek.suwaidi@example.com',
    phone: '+1 234 567 8909',
    joinDate: new Date('2026-03-22'),
    status: 'suspended',
    role: 'user',
    announcements: 6,
    points: 2890
  },
  {
    id: '10',
    name: 'Yasmin Al-Khaleej',
    email: 'yasmin.khaleej@example.com',
    phone: '+1 234 567 8910',
    joinDate: new Date('2026-03-22'),
    status: 'active',
    role: 'user',
    announcements: 14,
    points: 5120
  }
];

@Injectable({
  providedIn: 'root'
})
export class AdminUserService {
  private users = signal<User[]>(MOCK_USERS);
  users$ = computed(() => this.users());
  private API_URL = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,
    private logger: LoggerService
  ) {}

  // Load all users
  loadUsers(): void {
    this.getAllUsers().subscribe({
      next: (data) => this.users.set(data),
      error: (err) => this.logger.logApiError('Error loading users', err)
    });
  }

  // Get all users
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.API_URL}/users`);
  }

  // Get single user
  getUser(id: string): Observable<User> {
    return this.http.get<User>(`${this.API_URL}/users/${id}`);
  }

  // Suspend user account
  suspendUser(id: string): Observable<any> {
    return this.http.put<any>(`${this.API_URL}/users/${id}/suspend`, {});
  }

  // Unsuspend user account
  unsuspendUser(id: string): Observable<any> {
    return this.http.put<any>(`${this.API_URL}/users/${id}/unsuspend`, {});
  }

  // Soft delete user account
  deleteUser(id: string): Observable<any> {
    return this.http.delete<any>(`${this.API_URL}/users/${id}`);
  }

  // Get user activity history
  getUserActivity(id: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.API_URL}/users/${id}/activity`);
  }

  // Search users
  searchUsers(query: string): Observable<User[]> {
    return this.http.get<User[]>(`${this.API_URL}/users`, { params: { search: query } });
  }

  // Get users statistics
  getUsersStats(): Observable<any> {
    return this.http.get<any>(`${this.API_URL}/users/statistics`);
  }
}


