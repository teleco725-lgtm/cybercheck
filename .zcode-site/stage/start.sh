#!/bin/bash
set -e

cd "$(dirname "$0")"

# ZCode Sites runtime: port 3000, host 0.0.0.0
export PORT=${PORT:-3000}
export HOSTNAME=0.0.0.0
export NODE_ENV=production

# SQLite database in writable data dir (for future use when Prisma is wired up)
export DATABASE_URL="file:${DATA_DIR:-/data}/cybercheck.db"

# LLM config: Z.ai SDK auto-configures in Z.ai environments
# If not available, app degrades to rules engine (declared in UI banner)
export ZAI_AVAILABLE="${ZAI_AVAILABLE:-true}"

# Start Next.js standalone server (binds 0.0.0.0:3000 via env)
exec node server.js
