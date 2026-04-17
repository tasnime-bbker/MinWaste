import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { AzureStorageService } from './azure-storage.service';

/** Sert les photos uploadées (local ou Azure). */
@Controller('api/files')
export class FilesController {
  constructor(private azureStorageService: AzureStorageService) {}

  @Get(':name')
  async serve(@Param('name') name: string, @Res() res: Response) {
    const safe = path.basename(name);
    if (!safe || safe !== name) {
      throw new NotFoundException('Invalid file name');
    }

    // Si Azure est configuré, servir depuis Azure
    if (this.azureStorageService.isAzureConfigured()) {
      try {
        const { BlobServiceClient } = require('@azure/storage-blob');
        const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
        const containerName = process.env.CONTAINER_NAME;

        if (!connectionString || !containerName) {
          throw new NotFoundException('Azure not configured');
        }

        const blobServiceClient = BlobServiceClient.fromConnectionString(
          connectionString,
        );
        const containerClient = blobServiceClient.getContainerClient(containerName);
        const blockBlobClient = containerClient.getBlockBlobClient(safe);

        // Vérifier que le blob existe
        const exists = await blockBlobClient.exists();
        if (!exists) {
          throw new NotFoundException('Blob not found');
        }

        // Télécharger le blob et le servir
        const downloadBlockBlobResponse = await blockBlobClient.download(0);
        res.setHeader(
          'Content-Type',
          downloadBlockBlobResponse.contentType || 'application/octet-stream',
        );
        res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 year cache
        return downloadBlockBlobResponse.readableStreamBody!.pipe(res);
      } catch (error) {
        console.error('Error serving blob from Azure:', error);
        throw new NotFoundException('File not found');
      }
    }

    // Sinon, servir du disque local
    const filePath = path.join(process.cwd(), 'uploads', 'items', safe);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }
    return res.sendFile(path.resolve(filePath));
  }
}
