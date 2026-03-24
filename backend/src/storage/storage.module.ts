import { Module } from '@nestjs/common';
import { AzureStorageService } from './azure-storage.service';
import { StorageController } from './storage.controller';

@Module({
  controllers: [StorageController],
  providers: [AzureStorageService],
  exports: [AzureStorageService],
})
export class StorageModule {}
