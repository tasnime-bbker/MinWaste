import { Injectable, BadRequestException } from '@nestjs/common';
import { BlobServiceClient } from '@azure/storage-blob';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';

@Injectable()
export class AzureStorageService {
  private blobServiceClient: BlobServiceClient;
  private containerName: string;

  constructor() {
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    const containerName = process.env.CONTAINER_NAME;

    if (!connectionString || !containerName) {
      throw new Error('Azure Storage credentials not configured');
    }

    this.blobServiceClient = BlobServiceClient.fromConnectionString(
      connectionString,
    );
    this.containerName = containerName;
  }

  async uploadPhoto(file: Express.Multer.File): Promise<string> {
    const containerClient = this.blobServiceClient.getContainerClient(
      this.containerName,
    );

    // Créer un nom unique pour l'image (sans dossier)
    const extension = path.extname(file.originalname);
    const blobName = `${uuidv4()}${extension}`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    // Upload le fichier
    await blockBlobClient.upload(file.buffer, file.buffer.length, {
      blobHTTPHeaders: {
        blobContentType: file.mimetype,
      },
    });

    // Retourner seulement le nom du fichier
    return blobName;
  }

  async deletePhoto(blobName: string): Promise<void> {
    try {
      if (!blobName) {
        return;
      }

      const containerClient = this.blobServiceClient.getContainerClient(
        this.containerName,
      );
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);

      await blockBlobClient.delete();
    } catch (error) {
      console.error('Error deleting blob:', error);
    }
  }

  async downloadPhoto(blobName: string): Promise<Buffer> {
    try {
      if (!blobName) {
        throw new BadRequestException('Blob name is required');
      }

      const containerClient = this.blobServiceClient.getContainerClient(
        this.containerName,
      );
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);

      const downloadBlockBlobResponse = await blockBlobClient.download();
      return downloadBlockBlobResponse.readableStreamBody
        ? await this.streamToBuffer(downloadBlockBlobResponse.readableStreamBody)
        : Buffer.alloc(0);
    } catch (error: any) {
      // Handle 404 - blob not found
      if (error?.details?.errorCode === 'BlobNotFound' || error?.statusCode === 404) {
        console.warn(`Blob not found: ${blobName}`);
        throw new BadRequestException(`Photo not found: ${blobName}`);
      }
      
      console.error('Error downloading blob:', error);
      throw new BadRequestException('Failed to download photo');
    }
  }

  private async streamToBuffer(readableStream: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      readableStream.on('data', (data: Buffer) => {
        chunks.push(data);
      });
      readableStream.on('end', () => {
        resolve(Buffer.concat(chunks));
      });
      readableStream.on('error', reject);
    });
  }
}
