import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Announcement {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  category: string;
  locationLat: number;
  locationLng: number;
  locationAddr: string;
  status: 'ACTIVE' | 'HIDDEN' | 'UNAVAILABLE' | 'EXPIRED';
  fraudScore: number;
  createdAt: Date;
  expiresAt: Date;
  quantity: number;
  priceType: 'FREE' | 'UNIT' | 'WHOLESALE';
  priceValue: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminAnnouncementsService {
  private API_URL = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  // Get all announcements
  getAllAnnouncements(): Observable<Announcement[]> {
    return this.http.get<Announcement[]>(`${this.API_URL}/announcements`);
  }

  // Get single announcement
  getAnnouncement(id: string): Observable<Announcement> {
    return this.http.get<Announcement>(`${this.API_URL}/announcements/${id}`);
  }

  // Delete announcement
  deleteAnnouncement(id: string): Observable<any> {
    return this.http.delete<any>(`${this.API_URL}/announcements/${id}`);
  }

  // Update announcement status
  updateAnnouncementStatus(id: string, status: 'ACTIVE' | 'HIDDEN' | 'EXPIRED' | 'UNAVAILABLE'): Observable<any> {
    return this.http.put<any>(`${this.API_URL}/announcements/${id}/status`, { status });
  }

  // Get announcements statistics
  getAnnouncementsStats(): Observable<any> {
    return this.http.get<any>(`${this.API_URL}/announcements/statistics`);
  }
}
