#!/bin/bash

# ===========================================
# RIMU SCANS - Complete Backup Script
# ===========================================

set -e

# Configuration
BACKUP_DIR="/home/jupix/1-SIte de Scan/rimu-scans/backup-$(date +%Y%m%d_%H%M%S)"
PROJECT_DIR="/home/jupix/1-SIte de Scan/rimu-scans"
DB_BACKUP_FILE="$BACKUP_DIR/database/database_dump.sql"

echo "🔄 Starting complete backup of Rimu Scans..."
echo "📁 Backup directory: $BACKUP_DIR"
echo ""

# Create backup directory structure
mkdir -p "$BACKUP_DIR"/{database,prisma,src,public,scripts,config}

# 1. Backup Database
echo "📦 [1/7] Backing up database..."
mkdir -p "$BACKUP_DIR/database"

# Get database URL from .env
if [ -f "$PROJECT_DIR/.env" ]; then
    export $(grep -E "^DATABASE_URL=" "$PROJECT_DIR/.env" | xargs)
fi

# Export database using pg_dump if PostgreSQL
if command -v pg_dump &> /dev/null && [ ! -z "$DATABASE_URL" ]; then
    echo "   Using pg_dump for PostgreSQL..."
    pg_dump "$DATABASE_URL" > "$DB_BACKUP_FILE" 2>/dev/null || echo "   ⚠️ pg_dump failed, using Prisma export instead"
fi

# Also create a JSON export via Prisma (more portable)
cd "$PROJECT_DIR"
echo "   Creating Prisma data export..."
cat > "$BACKUP_DIR/database/export-data.ts" << 'EOF'
import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function exportAll() {
  const data: Record<string, unknown> = {};

  // Export all tables
  data.users = await prisma.user.findMany();
  data.mangas = await prisma.manga.findMany();
  data.chapters = await prisma.chapter.findMany();
  data.genres = await prisma.genre.findMany();
  data.comments = await prisma.comment.findMany();
  data.favorites = await prisma.favorite.findMany();
  data.readingHistory = await prisma.readingHistory.findMany();
  data.trackedSeries = await prisma.trackedSeries.findMany();
  data.appSettings = await prisma.appSettings.findMany();
  data.sliders = await prisma.slider.findMany();
  data.footerPages = await prisma.footerPage.findMany();
  data.profileBanners = await prisma.profileBanner.findMany();
  data.profileAvatars = await prisma.profileAvatar.findMany();
  data.adminLogs = await prisma.adminLog.findMany();

  // Write to file
  fs.writeFileSync('database_export.json', JSON.stringify(data, null, 2));
  console.log('Database exported successfully!');

  await prisma.$disconnect();
}

exportAll().catch(console.error);
EOF

# Run the export
npx tsx "$BACKUP_DIR/database/export-data.ts" 2>/dev/null && mv database_export.json "$BACKUP_DIR/database/" || echo "   ⚠️ JSON export skipped"

echo "   ✅ Database backup complete"

# 2. Backup Prisma Schema and Migrations
echo "📦 [2/7] Backing up Prisma schema and migrations..."
cp -r "$PROJECT_DIR/prisma" "$BACKUP_DIR/prisma/"
echo "   ✅ Prisma backup complete"

# 3. Backup Source Code (src/)
echo "📦 [3/7] Backing up source code..."
cp -r "$PROJECT_DIR/src" "$BACKUP_DIR/src/"
echo "   ✅ Source code backup complete"

# 4. Backup Public Assets (uploads, images, etc.)
echo "📦 [4/7] Backing up public assets..."
cp -r "$PROJECT_DIR/public" "$BACKUP_DIR/public/"
echo "   ✅ Public assets backup complete"

# 5. Backup Scripts
echo "📦 [5/7] Backing up scripts..."
cp -r "$PROJECT_DIR/scripts" "$BACKUP_DIR/scripts/" 2>/dev/null || mkdir -p "$BACKUP_DIR/scripts"
echo "   ✅ Scripts backup complete"

# 6. Backup Configuration Files
echo "📦 [6/7] Backing up configuration files..."
cp "$PROJECT_DIR/package.json" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/package-lock.json" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/tsconfig.json" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/next.config.ts" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/tailwind.config.ts" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/postcss.config.mjs" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/components.json" "$BACKUP_DIR/config/" 2>/dev/null || true
cp "$PROJECT_DIR/.env" "$BACKUP_DIR/config/.env.backup" 2>/dev/null || true
cp "$PROJECT_DIR/.env.local" "$BACKUP_DIR/config/.env.local.backup" 2>/dev/null || true
echo "   ✅ Configuration backup complete"

# 7. Create ZIP Archive
echo "📦 [7/7] Creating ZIP archive..."
cd "$(dirname "$BACKUP_DIR")"
BACKUP_NAME=$(basename "$BACKUP_DIR")
zip -r "${BACKUP_NAME}.zip" "$BACKUP_NAME" -x "*.git*" > /dev/null 2>&1

echo ""
echo "=========================================="
echo "✅ BACKUP COMPLETE!"
echo "=========================================="
echo ""
echo "📁 Backup folder: $BACKUP_DIR"
echo "📦 ZIP archive: ${BACKUP_DIR}.zip"
echo ""
echo "Contents:"
echo "  - database/     : Database dump & JSON export"
echo "  - prisma/       : Schema & migrations"
echo "  - src/          : All source code"
echo "  - public/       : Images, uploads, assets"
echo "  - scripts/      : Utility scripts"
echo "  - config/       : package.json, tsconfig, etc."
echo ""
du -sh "$BACKUP_DIR" "${BACKUP_DIR}.zip" 2>/dev/null || true
echo ""
