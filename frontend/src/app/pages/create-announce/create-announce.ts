import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  AnnounceFormComponent
} from '../../components/announce-form/announce-form';
import { AnnounceFormData } from '../../models/models';
import { ItemService } from '../../services/item.service';
import { LoggerService } from '../../services/logger.service';

@Component({
  selector: 'app-create-announce',
  standalone: true,
  imports: [CommonModule, AnnounceFormComponent],
  templateUrl: './create-announce.html',
  styleUrl: './create-announce.css',
})
export class CreateAnnouncePage {
  successMessage: string | null = null;
  errorMessage: string | null = null;
  isLoading = false;

  constructor(
    private itemService: ItemService,
    private router: Router,
    private logger: LoggerService
  ) {}

  onFormSubmit(formData: AnnounceFormData): void {
    this.logger.debug('Creating announcement from form data');
    this.isLoading = true;
    this.successMessage = null;
    this.errorMessage = null;

    this.itemService.createItem(formData).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = `Announcement "${response.title}" created successfully!`;
        this.errorMessage = null;

        // Clear success message after 5 seconds
        setTimeout(() => {
          this.successMessage = null;
        }, 5000);

        this.logger.info('Item created successfully');
      },
      error: (error) => {
        this.isLoading = false;
        this.logger.error('Error creating item', error);

        // Extract error message from backend response if available
        if (error.error && error.error.message) {
          this.errorMessage = error.error.message;
        } else if (error.statusText) {
          this.errorMessage = `Error: ${error.statusText}`;
        } else {
          this.errorMessage = 'An error occurred while creating the announcement. Please try again.';
        }
        this.successMessage = null;
      }
    });
  }
}

