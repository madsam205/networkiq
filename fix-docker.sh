#!/bin/bash

# Quick Fix for Docker Build Error

echo "Fixing Docker build issue..."

# Stop and remove existing containers
echo "Stopping existing containers..."
docker-compose down

# Remove any cached builds
echo "Cleaning Docker build cache..."
docker system prune -f

# Rebuild with no cache
echo "Rebuilding containers (this may take a few minutes)..."
docker-compose build --no-cache

# Start services
echo "Starting services..."
docker-compose up -d

echo ""
echo "✅ Fix applied! Checking status..."
docker-compose ps

echo ""
echo "If everything shows 'Up', open http://localhost:3000"
