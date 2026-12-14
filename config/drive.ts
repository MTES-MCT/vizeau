import env from '#start/env'
import { defineConfig, services } from '@adonisjs/drive'

// Tous les buckets sont chez le même hébergeur et partagent la même clé d'accès
const s3Connection = {
  credentials: {
    accessKeyId: env.get('S3_ACCESS_KEY'),
    secretAccessKey: env.get('S3_SECRET_KEY').release(),
  },
  region: env.get('S3_REGION'),
  endpoint: env.get('S3_ENDPOINT'),
  visibility: 'private' as const,
}

const driveConfig = defineConfig({
  default: env.get('DRIVE_DISK'),

  /**
   * The services object can be used to configure multiple file system
   * services each using the same or a different driver.
   */
  services: {
    userUploadsS3: services.s3({
      ...s3Connection,
      bucket: env.get('USER_UPLOADS_S3_BUCKET'),
    }),
    // For backward compat only, delete once the change is in production
    spaces: services.s3({
      ...s3Connection,
      bucket: env.get('USER_UPLOADS_S3_BUCKET'),
    }),
    // We don't use this bucket with drive at this moment, only through DuckDB,
    // But this way the configuration is centralized somewhere
    aacFilesS3: services.s3({
      ...s3Connection,
      bucket: env.get('AAC_FILES_S3_BUCKET'),
    }),
  },
})

export default driveConfig

declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof driveConfig> {}
}
