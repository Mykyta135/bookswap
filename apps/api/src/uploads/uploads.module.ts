import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { OrphanedUploads } from './orphaned-uploads.js';
import { MAINTENANCE_QUEUE, OrphanedUploadsProcessor } from './orphaned-uploads.processor.js';
import { UploadsController } from './uploads.controller.js';

@Module({
  imports: [BullModule.registerQueue({ name: MAINTENANCE_QUEUE })],
  controllers: [UploadsController],
  providers: [OrphanedUploads, OrphanedUploadsProcessor],
})
export class UploadsModule {}
