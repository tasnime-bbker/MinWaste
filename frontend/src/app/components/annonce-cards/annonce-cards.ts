import { Component, Input, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ItemService, ItemResponse } from '../../services/item.service';
import { API_CONFIG } from '../../services/api.config';
import { AnnounceNavigationService } from '../../services/announce-navigation.service';
import { SlugService } from '../../services/slug.service';
import { LoggerService } from '../../services/logger.service';

interface AnnonceData {
  id: string | number;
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
  selector: 'app-annonce-cards',
  imports: [CommonModule],
  templateUrl: './annonce-cards.html',
  styleUrl: './annonce-cards.scss',
})
export class AnnonceCards implements OnInit {
  @Input() sectionTitle: string = 'Announcements';
  @Input() sectionId: string = '';
  
  annonces = signal<AnnonceData[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  constructor(
    private itemService: ItemService,
    private router: Router,
    private announceNavigationService: AnnounceNavigationService,
    private slugService: SlugService,
    private logger: LoggerService
  ) {}

  ngOnInit() {
    this.loadAnnonces();
  }

  loadAnnonces() {
    this.isLoading.set(true);
    this.error.set(null);

    this.logger.debug('Fetching items from REST API...');

    this.itemService.getAllItems().subscribe({
      next: (data: ItemResponse[]) => {
        this.logger.logApiResponse('Items loaded from backend', data);
        const mappedData: AnnonceData[] = data
          .filter(item => item.status?.toUpperCase() !== 'HIDDEN')
          .map(item => {
            const photoUrl = item.photos && item.photos.length > 0 
              ? `${API_CONFIG.BASE_URL}/storage/photos/${item.photos[0]}` 
              : 'assets/placeholder.jpg';
            this.logger.debug(`Photo for "${item.title}":`, photoUrl);
            this.logger.debug(`Owner name for "${item.title}":`, item.ownerName);
            return {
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
              photos: item.photos && item.photos.length > 0 ? item.photos : undefined,
              ownerId: item.ownerId,
              ownerName: item.ownerName,
            };
          });
        this.annonces.set(mappedData);
        this.isLoading.set(false);
      },
      error: (err: any) => {
        this.logger.logApiError('Error loading items', err);
        
        this.error.set(`Failed to load announcements: ${err.message || 'Unknown error'}`);
        this.isLoading.set(false);
      },
    });
  }

  getPhotoUrl(photos: string[] | undefined): string {
    if (!photos || photos.length === 0) {
      return 'assets/placeholder.jpg';
    }
    
    const photoPath = photos[0];
    
    // If photo is already an asset path (e.g., 'assets/sandwish.jpg'), return as-is
    if (photoPath.startsWith('assets/')) {
      return photoPath;
    }
    
    // Otherwise treat as blob name and construct storage URL
    // Pattern: {API_BASE_URL}/storage/photos/{blobName}
    return `${API_CONFIG.BASE_URL}/storage/photos/${photoPath}`;
  }

  getStatusBadgeClass(status: string): string {
    return `status-${status.toLowerCase()}`;
  }

  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'active': 'Available',
      'pending': 'Available',
      'expired': 'Expired',
      'unavailable': 'Unavailable'
    };
    return labels[status.toLowerCase()] || status;
  }

  getPriceLabel(priceType: string): string {
    const labels: { [key: string]: string } = {
      'free': 'Free',
      'unit': 'Per unit',
      'bulk': 'In bulk'
    };
    return labels[priceType.toLowerCase()] || priceType;
  }

  isExpiringSoon(expiresAtDate?: string): boolean {
    if (!expiresAtDate) return false;
    const expiry = new Date(expiresAtDate);
    const now = new Date();
    const hoursUntilExpiry = (expiry.getTime() - now.getTime()) / 3600000;
    return hoursUntilExpiry <= 24 && hoursUntilExpiry > 0;
  }

  isExpired(expiresAtDate?: string): boolean {
    if (!expiresAtDate) return false;
    const expiry = new Date(expiresAtDate);
    return expiry < new Date();
  }

  getExpiryLabel(expiresAtDate?: string): string {
    if (!expiresAtDate) return '';
    const expiry = new Date(expiresAtDate);
    const now = new Date();
    const diffHours = Math.floor((expiry.getTime() - now.getTime()) / 3600000);
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 0) return 'Expired';
    if (diffHours < 1) return 'Expires in < 1h';
    if (diffHours < 24) return `Expires in ${diffHours}h`;
    return `Expires in ${diffDays}d`;
  }

  getTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  }

  openAnnonce(id: string | number): void {
    const selectedItem = this.annonces().find(item => item.id === id);
    if (selectedItem) {
      const itemResponse: ItemResponse = {
        id: String(selectedItem.id),
        title: selectedItem.title,
        description: selectedItem.description || '',
        category: selectedItem.category || '',
        locationLat: 0,
        locationLng: 0,
        locationAddr: selectedItem.location?.addr || '',
        expiresAt: selectedItem.expiresAt,
        quantity: selectedItem.quantity,
        priceType: selectedItem.priceType,
        priceValue: selectedItem.priceAmount || 0,
        status: selectedItem.status,
        ownerId: selectedItem.ownerId,
        ownerName: selectedItem.ownerName,
        createdAt: selectedItem.createdAt,
        photos: selectedItem.photos,
      };
      this.announceNavigationService.setSelectedItem(itemResponse);
      const slug = this.slugService.generateSlug(selectedItem.title, String(selectedItem.id));
      this.router.navigate(['/annonce', slug]);
    }
  }
}
