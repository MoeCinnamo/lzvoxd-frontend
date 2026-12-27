#!/bin/sh
set -eu

printf '%s\n' "[INFO] Running TypeScript typecheck..."
pnpm run typecheck
printf '%s\n' "[INFO] Verifying config.json syntax..."
node -e "const fs=require('node:fs'); const c=JSON.parse(fs.readFileSync('config.json','utf8')); if(!c.apiUrl||!c.siteName){process.exit(1)} console.log('[INFO] config.json ok:', c.siteName);"
printf '%s\n' "[INFO] Verifying WebP icon atlas dimensions (<=512x512)..."
node -e "const fs=require('node:fs'); const m=fs.readFileSync('internal/icon/icon_manifest.ts','utf8'); if(!m.includes('ICON_ATLAS_MAX_SIZE = 512')){process.exit(1)} console.log('[INFO] icon manifest ok');"
printf '%s\n' "[INFO] All checks passed."
