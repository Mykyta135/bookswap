import { BadRequestException, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectDisk, StorageDisk, uploadToDisk, type StoredUpload } from '@nestjs/storage';
import { ApiBody, ApiConsumes, ApiCreatedResponse } from '@nestjs/swagger';
import { IMAGES_DISK } from './storage.config.js';
import { uploadedImageSchema, type UploadedImage } from './uploads.schemas.js';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Book covers and avatars. The client uploads first and then saves the returned URL as `photoUrl`
 * or `avatarUrl`, so those contracts stay "a link" whether it was pasted or uploaded.
 */
@Controller('uploads')
@Can.Anyone()
export class UploadsController {
  constructor(@InjectDisk(IMAGES_DISK) private readonly images: StorageDisk) {}

  @Post('images')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ standardSchema: uploadedImageSchema })
  @UseInterceptors(
    FileInterceptor('file', {
      // The type comes from the file's bytes, not its name or the declared MIME type, and is checked
      // before anything is stored; the key is a random UUID, so names can't collide or traverse.
      storage: uploadToDisk({
        disk: IMAGES_DISK,
        contentTypes: IMAGE_TYPES,
        cacheControl: 'public, max-age=31536000, immutable',
      }),
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0 },
    }),
  )
  upload(@UploadedFile() file: StoredUpload | undefined): UploadedImage {
    if (!file) {
      throw new BadRequestException('Attach a JPEG, PNG or WebP image in the "file" field');
    }
    return { url: this.images.url(file.key) };
  }
}
