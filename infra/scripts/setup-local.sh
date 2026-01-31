#!/bin/bash

# Kameleon Platform - Local Development Setup Script

set -e

echo "🚀 Setting up Kameleon Platform local development environment..."

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
echo ""
echo "📋 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 20 or later.${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo -e "${RED}❌ Node.js version must be 20 or later. Current: $(node -v)${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

# Check pnpm
if ! command -v pnpm &> /dev/null; then
    echo -e "${YELLOW}⚠ pnpm is not installed. Installing...${NC}"
    npm install -g pnpm
fi
echo -e "${GREEN}✓ pnpm $(pnpm -v)${NC}"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker $(docker -v | cut -d' ' -f3 | tr -d ',')${NC}"

# Check Docker Compose
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose${NC}"

# Navigate to project root
cd "$(dirname "$0")/../.."

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
pnpm install

# Start Docker services
echo ""
echo "🐳 Starting Docker services (Postgres + Redis)..."
cd infra/docker
docker-compose up -d
cd ../..

# Wait for services to be ready
echo ""
echo "⏳ Waiting for services to be ready..."
sleep 5

# Check if Postgres is ready
until docker-compose -f infra/docker/docker-compose.yml exec -T postgres pg_isready -U postgres &> /dev/null; do
    echo "Waiting for Postgres..."
    sleep 2
done
echo -e "${GREEN}✓ Postgres is ready${NC}"

# Check if Redis is ready
until docker-compose -f infra/docker/docker-compose.yml exec -T redis redis-cli ping &> /dev/null; do
    echo "Waiting for Redis..."
    sleep 2
done
echo -e "${GREEN}✓ Redis is ready${NC}"

# Copy environment files if they don't exist
echo ""
echo "📝 Setting up environment files..."

if [ ! -f "apps/web/.env" ]; then
    cp apps/web/.env.example apps/web/.env
    echo -e "${GREEN}✓ Created apps/web/.env${NC}"
else
    echo -e "${YELLOW}⚠ apps/web/.env already exists${NC}"
fi

if [ ! -f "apps/api/.env" ]; then
    cp apps/api/.env.example apps/api/.env
    echo -e "${GREEN}✓ Created apps/api/.env${NC}"
else
    echo -e "${YELLOW}⚠ apps/api/.env already exists${NC}"
fi

if [ ! -f "apps/worker/.env" ]; then
    cp apps/worker/.env.example apps/worker/.env
    echo -e "${GREEN}✓ Created apps/worker/.env${NC}"
else
    echo -e "${YELLOW}⚠ apps/worker/.env already exists${NC}"
fi

# Generate Prisma Client
echo ""
echo "🔧 Generating Prisma Client..."
pnpm db:generate || echo -e "${YELLOW}⚠ Prisma schema not ready yet${NC}"

# Run migrations
echo ""
echo "🗄️  Running database migrations..."
pnpm db:migrate || echo -e "${YELLOW}⚠ No migrations to run yet${NC}"

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "📚 Next steps:"
echo "  1. Review and update .env files in apps/* directories"
echo "  2. Run 'pnpm dev' to start development servers"
echo "  3. Visit http://localhost:3000 for the web app"
echo "  4. Visit http://localhost:4000 for the API"
echo "  5. Visit http://localhost:5555 for Prisma Studio (docker-compose --profile tools up)"
echo ""
echo "🔗 Useful commands:"
echo "  pnpm dev           - Start all development servers"
echo "  pnpm build         - Build all apps"
echo "  pnpm lint          - Lint all code"
echo "  pnpm test          - Run all tests"
echo "  pnpm db:studio     - Open Prisma Studio"
echo "  pnpm db:migrate    - Run database migrations"
echo ""
echo "🐳 Docker services:"
echo "  docker-compose -f infra/docker/docker-compose.yml ps      - Check status"
echo "  docker-compose -f infra/docker/docker-compose.yml logs    - View logs"
echo "  docker-compose -f infra/docker/docker-compose.yml down    - Stop services"
echo ""
