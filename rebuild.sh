#!/bin/bash

echo "🔧 Fixing NetworkIQ Docker Build..."
echo ""

# Stop everything
echo "1. Stopping containers..."
docker-compose down

# Remove old images
echo "2. Removing old images..."
docker-compose rm -f

# Clear build cache
echo "3. Clearing Docker cache..."
docker builder prune -f

# Rebuild from scratch
echo "4. Rebuilding (this takes 3-5 minutes)..."
docker-compose build --no-cache --progress=plain

# Start services
echo "5. Starting services..."
docker-compose up -d

echo ""
echo "✅ Done! Checking status..."
sleep 5
docker-compose ps

echo ""
echo "🌐 If all services show 'Up', open: http://localhost:3000"
echo ""
echo "📊 To view logs: docker-compose logs -f"
