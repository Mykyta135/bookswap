import type { ConfigService } from '@nestjs/config';
import { S3Disk, type StorageModuleOptions } from '@nestjs/storage';
import type { Env } from '../config/env.schema.js';

export const IMAGES_DISK = 'images';

/**
 * One S3-compatible bucket: SeaweedFS locally (docker compose), R2 or S3 in the cloud.
 * Covers are public by nature (anyone can browse the catalogue), so the bucket is public-read and
 * the API returns plain URLs instead of signed ones.
 */
export function createStorageOptions(config: ConfigService<Env, true>): StorageModuleOptions {
  const accessKeyId = config.get('AWS_ACCESS_KEY_ID', { infer: true });
  const secretAccessKey = config.get('AWS_SECRET_ACCESS_KEY', { infer: true });
  return {
    default: IMAGES_DISK,
    disks: {
      [IMAGES_DISK]: new S3Disk({
        bucket: config.get('S3_BUCKET', { infer: true }),
        region: config.get('S3_REGION', { infer: true }),
        endpoint: config.get('S3_ENDPOINT', { infer: true }),
        // SeaweedFS and MinIO address buckets by path, not by subdomain.
        forcePathStyle: true,
        publicUrl: config.get('S3_PUBLIC_URL', { infer: true }),
        credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
        timeout: '10s',
      }),
    },
  };
}
