import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NavBar } from '../../components/nav-bar/nav-bar';
import { AnnonceData, AnnonceDataService } from '../../services/annonce-data.service';
import { SlugService } from '../../services/slug.service';
import { API_CONFIG } from '../../services/api.config';

@Component({
  selector: 'app-annonce-detail',
  imports: [CommonModule, NavBar],
  templateUrl: './annonce-detail.html',
  styleUrl: './annonce-detail.scss',
})
export class AnnonceDetail implements OnInit, OnDestroy {
  annonce: AnnonceData | null = null;
  selectedPhotoIndex = 0;
  isLoading = false;
  error: string | null = null;

  private routeSubscription: Subscription | null = null;
  private annonceSubscription: Subscription | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly annonceDataService: AnnonceDataService,
    private readonly slugService: SlugService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug')?.trim();

      if (!slug) {
        this.error = 'Invalid annonce link.';
        this.annonce = null;
        this.isLoading = false;
        return;
      }

      this.loadAnnonceBySlug(slug);
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
    this.annonceSubscription?.unsubscribe();
  }

  private resolvePhotoUrl(photo: string): string {
    if (!photo) {
      return 'assets/placeholder.jpg';
    }

    if (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('assets/')) {
      return photo;
    }

    return `${API_CONFIG.BASE_URL}/storage/photos/${photo}`;
  }

  private loadAnnonceBySlug(slug: string): void {
    this.annonceSubscription?.unsubscribe();
    this.isLoading = true;
    this.error = null;

    this.annonceSubscription = this.annonceDataService.getAnnonces().subscribe({
      next: (annonces) => {
        const id = this.slugService.extractIdFromSlug(slug, annonces);
        
        if (!id) {
          this.error = 'Annonce not found.';
          this.annonce = null;
          this.isLoading = false;
          return;
        }

        this.loadAnnonce(id);
      },
      error: (err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.error = `Failed to load annonce: ${message}`;
        this.annonce = null;
        this.isLoading = false;
      },
    });
  }

  loadAnnonce(id: string): void {
    this.annonceSubscription?.unsubscribe();
    this.isLoading = true;
    this.error = null;

    this.annonceSubscription = this.annonceDataService.getAnnonceById(id).subscribe({
      next: (annonce) => {
        if (annonce) {
          this.annonce = {
            ...annonce,
            photos: (annonce.photos ?? []).map((photo) => this.resolvePhotoUrl(photo)),
          };
          this.selectedPhotoIndex = 0;
          this.isLoading = false;
          return;
        }

        this.loadAnnonceFromList(id);
      },
      error: () => {
        this.loadAnnonceFromList(id);
      },
    });
  }

  private loadAnnonceFromList(id: string): void {
    this.annonceSubscription?.unsubscribe();

    this.annonceSubscription = this.annonceDataService.getAnnonces().subscribe({
      next: (annonces) => {
        const matchedAnnonce = annonces.find((item) => item.id === id) ?? null;
        this.annonce = matchedAnnonce
          ? {
              ...matchedAnnonce,
              photos: (matchedAnnonce.photos ?? []).map((photo) => this.resolvePhotoUrl(photo)),
            }
          : null;
        this.selectedPhotoIndex = 0;

        if (!matchedAnnonce) {
          this.error = 'Annonce not found.';
        }

        this.isLoading = false;
      },
      error: (err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.error = `Failed to load annonce: ${message}`;
        this.annonce = null;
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
    if (!this.annonce || !this.annonce.photos || this.annonce.photos.length === 0) {
      return 'assets/placeholder.jpg';
    }

    return this.annonce.photos[this.selectedPhotoIndex] ?? this.annonce.photos[0];
  }

  getOwnerName(): string {
    if (!this.annonce) {
      return 'Seller';
    }

    return this.annonce.owner?.displayName?.trim() || 'Seller';
  }

  getOwnerInitial(): string {
    const ownerName = this.getOwnerName();
    return ownerName.charAt(0).toUpperCase();
  }

  getEffectiveStatus(annonce: AnnonceData): string {
    if (annonce.expiresAt) {
      const expiresAt = new Date(annonce.expiresAt);
      if (!Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() < Date.now()) {
        return 'expired';
      }
    }

    return annonce.status.toLowerCase();
  }

  getStatusClass(annonce: AnnonceData): string {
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

  getStarIcons(fraudScore?: number): string[] {
    const normalized = Math.max(0, Math.min(5, 5 - Number(fraudScore ?? 0) / 20));
    const fullStars = Math.floor(normalized);
    const hasHalfStar = normalized - fullStars >= 0.5;
    const icons: string[] = [];

    for (let index = 0; index < fullStars; index += 1) {
      icons.push('★');
    }

    if (hasHalfStar) {
      icons.push('⯨');
    }

    while (icons.length < 5) {
      icons.push('☆');
    }

    return icons;
  }

  getFormattedStars(fraudScore?: number): string {
    const normalized = Math.max(0, Math.min(5, 5 - Number(fraudScore ?? 0) / 20));
    return normalized.toFixed(1);
  }

  getFraudLevel(fraudScore?: number): string {
    if (fraudScore === undefined || fraudScore === null) {
      return 'Unknown';
    }

    if (fraudScore < 20) {
      return 'Low';
    }

    if (fraudScore < 60) {
      return 'Medium';
    }

    return 'High';
  }

  getFraudPercent(fraudScore?: number): number {
    if (fraudScore === undefined || fraudScore === null) {
      return 0;
    }

    return Math.max(0, Math.min(100, Number(fraudScore)));
  }

  getReviewStars(rating: number): string {
    const normalizedRating = Math.max(1, Math.min(5, Math.round(rating || 0)));
    return `${'★'.repeat(normalizedRating)}${'☆'.repeat(5 - normalizedRating)}`;
  }

  orderAnnonce(): void {
    if (!this.annonce) {
      return;
    }

    this.router.navigate(['/messages'], {
      queryParams: {
        recipientId: this.annonce.ownerId,
      },
    });
  }

  contactOwner(): void {
    if (!this.annonce) {
      return;
    }

    this.router.navigate(['/messages'], {
      queryParams: {
        recipientId: this.annonce.ownerId,
      },
    });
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
