import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ItemService, ItemResponse } from '../../services/item.service';
import { AnnounceListComponent } from '../../components/announce-list/announce-list';

@Component({
  selector: 'app-announce-history',
  standalone: true,
  imports: [CommonModule, RouterModule, AnnounceListComponent],
  templateUrl: './announce-history.html',
  styleUrl: './announce-history.css',
})
export class AnnounceHistoryPage implements OnInit {
  announces: ItemResponse[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  emptyMessage: string | null = null;

  constructor(private itemService: ItemService) {}

  ngOnInit(): void {
    this.loadUserAnnounces();
  }

  loadUserAnnounces(): void {
    this.isLoading = true;
    this.errorMessage = null;
    this.emptyMessage = null;

    this.itemService.getUserAnnounces().subscribe({
      next: (data) => {
        this.isLoading = false;
        if (data.length === 0) {
          this.emptyMessage = 'You have no announcements yet. Create one now!';
        } else {
          this.announces = data;
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading announcements:', error);
        this.errorMessage = 'Failed to load your announcements. Please try again.';
      },
    });
  }

  onAnnounceDeleted(announceId: string): void {
    this.announces = this.announces.filter((a) => a.id !== announceId);
  }

  onAnnounceUpdated(updatedAnnounce: ItemResponse): void {
    const index = this.announces.findIndex((a) => a.id === updatedAnnounce.id);
    if (index !== -1) {
      this.announces[index] = updatedAnnounce;
    }
  }
}
