-- AlterTable
ALTER TABLE "images" ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "original_name" SET DEFAULT 'unknown',
ALTER COLUMN "url" SET DEFAULT '',
ALTER COLUMN "size" SET DEFAULT 0,
ALTER COLUMN "mime_type" SET DEFAULT 'application/octet-stream';
