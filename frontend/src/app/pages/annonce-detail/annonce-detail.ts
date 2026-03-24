import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NavBar } from '../../components/nav-bar/nav-bar';
import { ItemService, ItemResponse } from '../../services/item.service';

interface AnnonceDetailData {
  id: string;
  title: string;
  description?: string;
  category?: string;
  location?: { addr: string };
  status: string;
  priceType: string;
  priceAmount?: number;
  quantity: number;
  createdAt: string;
  expiresAt?: string;
  photos?: string[];
  ownerId: string;
}

@Component({
  selector: 'app-annonce-detail',
  imports: [CommonModule, NavBar],
  templateUrl: './annonce-detail.html',
  styleUrl: './annonce-detail.scss',
})
export class AnnonceDetail implements OnInit, OnDestroy {
  annonce: AnnonceDetailData | null = null;
  selectedPhotoIndex = 0;
  isLoading = false;
  error: string | null = null;

  private routeSubscription: Subscription | null = null;
  private annonceSubscription: Subscription | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly itemService: ItemService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');

      if (!idParam || idParam.trim() === '') {
        this.error = 'Invalid annonce id.';
        this.annonce = null;
        this.isLoading = false;
        return;
      }

      this.loadAnnonce(idParam);
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
    this.annonceSubscription?.unsubscribe();
  }

  loadAnnonce(id: string): void {
    this.annonceSubscription?.unsubscribe();
    this.isLoading = true;
    this.error = null;

    this.annonceSubscription = this.itemService.getItemById(id).subscribe({
      next: (item: ItemResponse) => {
        // Block access to HIDDEN announcements on public page
        if (item && item.status?.toUpperCase() === 'HIDDEN') {
          this.error = 'Annonce not found.';
          this.isLoading = false;
          return;
        }

        if (item) {
          this.annonce = {
            id: item.id,
            title: item.title,
            description: item.description,
            category: item.category,
            location: { addr: item.locationAddr },
            status: item.status,
            priceType: item.priceType,
            priceAmount: item.priceValue,
            quantity: item.quantity,
            createdAt: item.createdAt,
            expiresAt: item.expiresAt,
            photos: [],
            ownerId: item.ownerId,
          };
          this.selectedPhotoIndex = 0;
          this.isLoading = false;
          return;
        }

        this.error = 'Annonce not found.';
        this.isLoading = false;
      },
      error: (err: unknown) => {
        console.error('Error loading annonce:', err);
        this.error = 'Failed to load annonce details.';
        this.isLoading = false;
      },
    });
  }

  selectPhoto(index: number): void {
    if (!this.annonce || !this.annonce.photos || index < 0 || index >= this.annonce.photos.length) {
      return;
    }

    this.selectedPhotoIndex = index;
  }

  getSelectedPhoto(): string {
    if (!this.annonce) {
      return 'assets/placeholder.jpg';
    }

    if (!this.annonce.photos || this.annonce.photos.length === 0) {
      return 'assets/placeholder.jpg';
    }

    return this.annonce.photos[this.selectedPhotoIndex] ?? this.annonce.photos[0];
  }

  getEffectiveStatus(annonce: AnnonceDetailData): string {
    if (annonce.expiresAt) {
      const expiresAt = new Date(annonce.expiresAt);
      if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() < Date.now()) {
        return 'expired';
      }
    }

    return annonce.status.toLowerCase();
  }

  getStatusClass(annonce: AnnonceDetailData): string {
    return `status-${this.getEffectiveStatus(annonce)}`;
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: 'Available',
      pending: 'Available',
      expired: 'Expired',
      unavailable: 'Unavailable',
    };

    return labels[status.toLowerCase()] ?? status;
  }

  getPriceLabel(priceType: string): string {
    const labels: Record<string, string> = {
      free: 'Free',
      unit: 'Per unit',
      bulk: 'In bulk',
    };

    return labels[priceType.toLowerCase()] ?? priceType;
  }

  orderAnnonce(): void {
    if (!this.annonce) {
      return;
    }

    console.log('Order item:', this.annonce.id);
    // Navigate or open order dialog
  }

  contactOwner(): void {
    if (!this.annonce) {
      return;
    }

    console.log('Contact owner:', this.annonce.ownerId);
    // Navigate or open contact dialog
  }

  getTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
      return `${diffMins}m ago`;
    }

    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }

    return `${diffDays}d ago`;
  }
}
