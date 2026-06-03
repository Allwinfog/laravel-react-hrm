#!/bin/bash

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}"
echo "  ██╗  ██╗██████╗ ███╗   ███╗"
echo "  ██║  ██║██╔══██╗████╗ ████║"
echo "  ███████║██████╔╝██╔████╔██║"
echo "  ██╔══██║██╔══██╗██║╚██╔╝██║"
echo "  ██║  ██║██║  ██║██║ ╚═╝ ██║"
echo "  ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝"
echo -e "       HRM Platform Installer${NC}"
echo ""

log() { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
error() { echo -e "${RED}[✗]${NC} $1"; exit 1; }
info() { echo -e "${BLUE}[i]${NC} $1"; }

# Check dependencies
info "Checking dependencies..."
command -v docker >/dev/null 2>&1 || error "Docker is not installed. Please install Docker first."
command -v docker-compose >/dev/null 2>&1 || docker compose version >/dev/null 2>&1 || error "Docker Compose is not installed."
log "Docker found"

# Setup .env
if [ ! -f .env ]; then
    cp .env.example .env
    log "Created .env file"
else
    warn ".env already exists, skipping"
fi

# Prompt for Pusher credentials
echo ""
echo -e "${CYAN}Configure Pusher for real-time chat (optional, skip to use without chat):${NC}"
read -p "Pusher App ID (press Enter to skip): " PUSHER_APP_ID
if [ ! -z "$PUSHER_APP_ID" ]; then
    read -p "Pusher App Key: " PUSHER_APP_KEY
    read -p "Pusher App Secret: " PUSHER_APP_SECRET
    read -p "Pusher Cluster (default: mt1): " PUSHER_CLUSTER
    PUSHER_CLUSTER=${PUSHER_CLUSTER:-mt1}
    
    sed -i.bak "s/PUSHER_APP_ID=.*/PUSHER_APP_ID=$PUSHER_APP_ID/" .env
    sed -i.bak "s/PUSHER_APP_KEY=.*/PUSHER_APP_KEY=$PUSHER_APP_KEY/" .env
    sed -i.bak "s/PUSHER_APP_SECRET=.*/PUSHER_APP_SECRET=$PUSHER_APP_SECRET/" .env
    sed -i.bak "s/PUSHER_APP_CLUSTER=.*/PUSHER_APP_CLUSTER=$PUSHER_CLUSTER/" .env
    sed -i.bak "s/VITE_PUSHER_APP_CLUSTER=.*/VITE_PUSHER_APP_CLUSTER=$PUSHER_CLUSTER/" .env
    rm -f .env.bak
    log "Pusher configured"
fi

echo ""
info "Building and starting Docker containers..."
docker-compose up -d --build

info "Waiting for MySQL to be ready..."
sleep 15

info "Generating application key..."
docker-compose exec -T php php artisan key:generate

info "Running database migrations..."
docker-compose exec -T php php artisan migrate --force

info "Seeding database..."
docker-compose exec -T php php artisan db:seed --force

info "Creating storage link..."
docker-compose exec -T php php artisan storage:link

info "Caching configuration..."
docker-compose exec -T php php artisan config:cache
docker-compose exec -T php php artisan route:cache

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║     HRM Platform Installed!              ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║  App URL:  http://localhost:8000          ║${NC}"
echo -e "${GREEN}║  Vite Dev: http://localhost:5173          ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║  Admin:    admin@hrm.com / password      ║${NC}"
echo -e "${GREEN}║  HR:       hr@hrm.com / password         ║${NC}"
echo -e "${GREEN}║  Employee: john@hrm.com / password       ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "${CYAN}Development mode (hot reload):${NC}"
echo "  docker-compose up"
echo ""
echo -e "${CYAN}Production build:${NC}"
echo "  docker-compose exec node npm run build"
echo ""
