import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NavBar } from '../../components/nav-bar/nav-bar';
import { ItemService, ItemResponse } from '../../services/item.service';
import { AnnounceNavigationService } from '../../services/announce-navigation.service';
import { API_CONFIG } from '../../services/api.config';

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
  ownerName?: string;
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

  private annonceSubscription: Subscription | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly itemService: ItemService,
    private readonly router: Router,
    private readonly announceNavigationService: AnnounceNavigationService
  ) {}

  ngOnInit(): void {
    // Get the item from the navigation service (passed securely without exposing ID in URL)
    const selectedItem = this.announceNavigationService.getSelectedItem();
    
    if (!selectedItem) {
      this.error = 'No annonce selected. Please return and select an item.';
      this.annonce = null;
      this.isLoading = false;
      return;
    }

    // Block access to HIDDEN announcements on public page
    if (selectedItem && selectedItem.status?.toUpperCase() === 'HIDDEN') {
      this.error = 'Annonce not found.';
      this.annonce = null;
      this.isLoading = false;
      return;
    }

    // Map the item to annonce detail format with proper photo URLs
    this.annonce = {
      id: selectedItem.id,
      title: selectedItem.title,
      description: selectedItem.description,
      category: selectedItem.category,
      location: { addr: selectedItem.locationAddr },
      status: selectedItem.status,
      priceType: selectedItem.priceType,
      priceAmount: selectedItem.priceValue,
      quantity: selectedItem.quantity,
      createdAt: selectedItem.createdAt,
      expiresAt: selectedItem.expiresAt,
      photos: selectedItem.photos && selectedItem.photos.length > 0 
        ? selectedItem.photos.map(blobName => this.buildPhotoUrl(blobName))
        : [],
      ownerId: selectedItem.ownerId,
      ownerName: selectedItem.ownerName,
    };
    console.log('📋 Annonce Detail - Owner Info:', {
      ownerId: selectedItem.ownerId,
      ownerName: selectedItem.ownerName,
      fullItem: selectedItem
    });
    this.selectedPhotoIndex = 0;
    this.isLoading = false;
  }

  ngOnDestroy(): void {
    this.annonceSubscription?.unsubscribe();
  }

  buildPhotoUrl(blobName: string): string {
    // Construct the secure photo URL using the storage endpoint
    // Pattern: {API_BASE_URL}/storage/photos/{blobName}
    return `${API_CONFIG.BASE_URL}/storage/photos/${blobName}`;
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

  getOwnerName(): string {
    if (!this.annonce) {
      return 'Seller';
    }
    
    // Return owner name if available, otherwise fallback to "Seller"
    return this.annonce.ownerName && this.annonce.ownerName.trim() ? this.annonce.ownerName : 'Seller';
  }

  getOwnerInitial(): string {
    const ownerName = this.getOwnerName();
    return ownerName.charAt(0).toUpperCase();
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

  getStarIcons(stars?: number): string[] {
    const normalized = Math.max(0, Math.min(5, Number(stars ?? 0)));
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

  getFormattedStars(stars?: number): string {
    const normalized = Math.max(0, Math.min(5, Number(stars ?? 0)));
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
