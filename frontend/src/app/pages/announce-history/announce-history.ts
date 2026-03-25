import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ItemService, ItemResponse } from '../../services/item.service';
import { AnnounceListComponent } from '../../components/announce-list/announce-list';
import { LoggerService } from '../../services/logger.service';

@Component({
  selector: 'app-announce-history',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AnnounceListComponent],
  templateUrl: './announce-history.html',
  styleUrl: './announce-history.css',
})
export class AnnounceHistoryPage implements OnInit {
  announces: ItemResponse[] = [];
  filteredAnnounces: ItemResponse[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  emptyMessage: string | null = null;

  // Filter properties
  filterCategory: string = '';
  filterStatus: string = '';
  categories: string[] = [];
  statuses: string[] = ['active', 'expired', 'Unavailable'];

  constructor(
    private itemService: ItemService,
    private logger: LoggerService
  ) {}

  ngOnInit(): void {
    this.loadUserAnnounces();
  }

  loadUserAnnounces(): void {
    this.isLoading = true;
    this.errorMessage = null;
    this.emptyMessage = null;

    const userId = localStorage.getItem('userId');
    this.logger.debug('Loading announce history for user');

    this.itemService.getUserAnnounces().subscribe({
      next: (data) => {
        this.isLoading = false;
        this.logger.logApiResponse('Announcements fetched', data);
        if (data.length === 0) {
          this.emptyMessage = 'You have no announcements yet. Create one now!';
        } else {
          this.announces = data;
          // Extract unique categories and sort
          this.categories = [...new Set(data.map(a => a.category))].sort();
          this.applyFilters();
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.logger.logApiError('Error loading announcements', error);
        this.errorMessage = 'Failed to load your announcements. Please try again.';
      },
    });
  }

  applyFilters(): void {
    this.filteredAnnounces = this.announces.filter((announce) => {
      const matchCategory = !this.filterCategory || announce.category === this.filterCategory;
      const matchStatus = !this.filterStatus || announce.status.toUpperCase() === this.filterStatus.toUpperCase();
      return matchCategory && matchStatus;
    });
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  resetFilters(): void {
    this.filterCategory = '';
    this.filterStatus = '';
    this.applyFilters();
  }

  onAnnounceDeleted(announceId: string): void {
    this.announces = this.announces.filter((a) => a.id !== announceId);
    this.applyFilters();
  }

  onAnnounceUpdated(updatedAnnounce: ItemResponse): void {
    const index = this.announces.findIndex((a) => a.id === updatedAnnounce.id);
    if (index !== -1) {
      this.announces[index] = updatedAnnounce;
    }
    this.applyFilters();
  }
}
