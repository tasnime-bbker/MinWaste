import {
  Controller,
  Get,
  Param,
  Res,
  BadRequestException,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { Response } from 'express';
import { AzureStorageService } from './azure-storage.service';

@Controller('api/storage')
export class StorageController {
  constructor(private storageService: AzureStorageService) {}

  /**
   * GET /api/storage/photos/:blobName
   * Downloads a photo from Azure Storage and serves it as binary
   * Secure - no credentials exposed, URL doesn't contain secrets
   * Frontend usage: <img src="/api/storage/photos/uuid.jpg" />
   * 
   * Returns:
   * - 200: Image binary data
   * - 404: Photo not found (blob doesn't exist)
   * - 400: Invalid blob name
   */
  @Get('photos/:blobName')
  async getPhoto(
    @Param('blobName') blobName: string,
    @Res() res: Response,
  ): Promise<void> {
    if (!blobName) {
      throw new BadRequestException('Blob name is required');
    }

    try {
      const buffer = await this.storageService.downloadPhoto(blobName);

      // Determine content type based on file extension
      const ext = blobName.toLowerCase().split('.').pop() || '';
      const contentTypeMap: { [key: string]: string } = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
        svg: 'image/svg+xml',
      };

      const contentType = contentTypeMap[ext] || 'application/octet-stream';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
      res.setHeader('Content-Disposition', `inline; filename="${blobName}"`);
      
      res.send(buffer);
    } catch (error: any) {
      // Check if it's a "photo not found" error
      if (error?.message?.includes('Photo not found')) {
        throw new NotFoundException(`Photo not found: ${blobName}`);
      }
      
      console.error('Error retrieving photo:', error);
      throw new HttpException('Failed to retrieve photo', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}

