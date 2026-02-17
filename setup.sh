#!/bin/bash

# NetworkIQ Automated Setup Script
# This script will set up and launch NetworkIQ on your machine

set -e  # Exit on any error

echo "=================================="
echo "NetworkIQ Setup Script"
echo "=================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is installed
echo -e "${BLUE}Checking prerequisites...${NC}"
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed${NC}"
    echo "Please install Docker Desktop from: https://www.docker.com/products/docker-desktop"
    exit 1
fi
echo -e "${GREEN}✅ Docker is installed${NC}"

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Docker Compose is installed${NC}"

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo -e "${YELLOW}⚠️  Docker is not running${NC}"
    echo "Please start Docker Desktop and run this script again"
    exit 1
fi
echo -e "${GREEN}✅ Docker is running${NC}"
echo ""

# Get current directory
CURRENT_DIR=$(pwd)
echo -e "${BLUE}Working directory: ${CURRENT_DIR}${NC}"
echo ""

# Setup environment variables
echo -e "${BLUE}Step 1: Setting up environment variables...${NC}"
if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    
    # Generate JWT secret
    JWT_SECRET=$(openssl rand -base64 32)
    
    # Update .env file
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|g" backend/.env
        sed -i '' "s|DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -base64 16)|g" backend/.env
    else
        # Linux
        sed -i "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|g" backend/.env
        sed -i "s|DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -base64 16)|g" backend/.env
    fi
    
    echo -e "${GREEN}✅ Environment file created${NC}"
else
    echo -e "${YELLOW}⚠️  Environment file already exists, skipping${NC}"
fi
echo ""

# Pull Docker images
echo -e "${BLUE}Step 2: Downloading Docker images (this may take 2-5 minutes)...${NC}"
docker-compose pull
echo -e "${GREEN}✅ Docker images downloaded${NC}"
echo ""

# Start services
echo -e "${BLUE}Step 3: Starting services...${NC}"
docker-compose up -d

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ All services started successfully!${NC}"
else
    echo -e "${RED}❌ Failed to start services${NC}"
    echo "Check logs with: docker-compose logs"
    exit 1
fi
echo ""

# Wait for services to be ready
echo -e "${BLUE}Step 4: Waiting for services to initialize...${NC}"
echo "This may take 30-60 seconds..."

# Wait for backend to be ready
for i in {1..30}; do
    if curl -s http://localhost:3001/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is ready!${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${YELLOW}⚠️  Backend is taking longer than expected${NC}"
        echo "You can check logs with: docker-compose logs backend"
    fi
    sleep 2
done
echo ""

# Display status
echo -e "${BLUE}Checking service status...${NC}"
docker-compose ps
echo ""

# Success message
echo "=================================="
echo -e "${GREEN}✅ NetworkIQ is running!${NC}"
echo "=================================="
echo ""
echo -e "${BLUE}Access your application:${NC}"
echo "  🌐 Frontend:  http://localhost:3000"
echo "  🔧 Backend:   http://localhost:3001"
echo "  🗄️  Database: localhost:5432"
echo ""
echo -e "${BLUE}Quick start:${NC}"
echo "  1. Open http://localhost:3000 in your browser"
echo "  2. Click 'Sign In' → 'Sign up'"
echo "  3. Create an account"
echo "  4. Click 'Load Sample Data' to see it in action"
echo ""
echo -e "${BLUE}Useful commands:${NC}"
echo "  📊 View logs:        docker-compose logs -f"
echo "  🔄 Restart:          docker-compose restart"
echo "  🛑 Stop:             docker-compose down"
echo "  🗑️  Reset all data:   docker-compose down -v"
echo ""
echo -e "${YELLOW}Note: To add Stripe payment features, add your keys to backend/.env${NC}"
echo ""
echo "=================================="
echo -e "${GREEN}Setup complete! Enjoy NetworkIQ! 🚀${NC}"
echo "=================================="
