import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ItemResponse, ItemService } from '../../services/item.service';

@Component({
  selector: 'app-announce-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './announce-list.html',
  styleUrl: './announce-list.css',
})
export class AnnounceListComponent implements OnInit {
  @Input() announces: ItemResponse[] = [];
  @Output() announceDeleted = new EventEmitter<string>();
  @Output() announceUpdated = new EventEmitter<ItemResponse>();

  editingId: string | null = null;
  expandedId: string | null = null;
  editFormData: { [key: string]: any } = {};
  deletingId: string | null = null;
  isSubmitting = false;
  errorMessage: string | null = null;

  constructor(private itemService: ItemService) {}

  ngOnInit(): void {}

  toggleExpand(announceId: string): void {
    this.expandedId = this.expandedId === announceId ? null : announceId;
  }

  startEdit(announce: ItemResponse): void {
    this.editingId = announce.id;
    this.editFormData = {
      title: announce.title,
      description: announce.description,
      category: announce.category,
      quantity: announce.quantity,
      priceType: announce.priceType,
      priceValue: announce.priceValue,
    };
  }

  cancelEdit(): void {
    this.editingId = null;
    this.editFormData = {};
    this.errorMessage = null;
  }

  saveEdit(announceId: string): void {
    if (!this.editingId) return;

    this.isSubmitting = true;
    this.errorMessage = null;

    this.itemService.updateItem(announceId, this.editFormData).subscribe({
      next: (updatedAnnounce) => {
        this.isSubmitting = false;
        this.announceUpdated.emit(updatedAnnounce);
        this.editingId = null;
        this.editFormData = {};
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error updating announcement:', error);
        this.errorMessage = error.error?.message || 'Failed to update announcement';
      },
    });
  }

  confirmDelete(announceId: string): void {
    this.deletingId = announceId;
  }

  cancelDelete(): void {
    this.deletingId = null;
  }

  deleteAnnounce(announceId: string): void {
    this.isSubmitting = true;

    this.itemService.deleteItem(announceId).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.announceDeleted.emit(announceId);
        this.deletingId = null;
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error deleting announcement:', error);
        this.errorMessage = error.error?.message || 'Failed to delete announcement';
      },
    });
  }

  getStatusBadgeClass(status: string): string {
    switch (status?.toUpperCase()) {
      case 'PENDING':
        return 'badge-pending';
      case 'ACTIVE':
        return 'badge-active';
      case 'COMPLETED':
        return 'badge-completed';
      case 'EXPIRED':
        return 'badge-expired';
      default:
        return 'badge-default';
    }
  }

  getFormattedDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
}
