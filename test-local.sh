#!/bin/bash
# NetworkIQ Local Testing Script
# This script helps you test the platform locally

echo "=================================="
echo "NetworkIQ Local Testing Setup"
echo "=================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker Desktop first:"
    echo "   - Mac: https://docs.docker.com/desktop/install/mac-install/"
    echo "   - Windows: https://docs.docker.com/desktop/install/windows-install/"
    echo "   - Linux: https://docs.docker.com/engine/install/"
    exit 1
fi

echo "✅ Docker is installed"

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed"
    exit 1
fi

echo "✅ Docker Compose is installed"
echo ""

# Navigate to project directory
cd "$(dirname "$0")"

# Step 1: Setup environment
echo "Step 1: Setting up environment variables..."
if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    echo "✅ Created backend/.env file"
    
    # Generate a random JWT secret
    JWT_SECRET=$(openssl rand -base64 32)
    
    # Update the .env file with generated secret
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|g" backend/.env
    else
        # Linux
        sed -i "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|g" backend/.env
    fi
    
    echo "✅ Generated JWT secret"
    echo ""
    echo "📝 Note: For full functionality, add your Stripe keys to backend/.env"
    echo "   Get them from: https://dashboard.stripe.com/test/apikeys"
else
    echo "✅ Environment file already exists"
fi

echo ""

# Step 2: Start services
echo "Step 2: Starting Docker containers..."
echo "This may take a few minutes on first run..."
docker-compose up -d

if [ $? -eq 0 ]; then
    echo "✅ All services started successfully!"
else
    echo "❌ Failed to start services. Check Docker logs."
    exit 1
fi

echo ""

# Step 3: Wait for services to be ready
echo "Step 3: Waiting for services to initialize..."
sleep 10

# Check if backend is responding
echo "Checking backend..."
for i in {1..30}; do
    if curl -s http://localhost:3001/health > /dev/null 2>&1; then
        echo "✅ Backend is ready!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "⚠️  Backend taking longer than expected. Check logs with: docker-compose logs backend"
    fi
    sleep 2
done

echo ""

# Step 4: Show status
echo "=================================="
echo "✅ NetworkIQ is running!"
echo "=================================="
echo ""
echo "Access your application:"
echo "  🌐 Frontend:  http://localhost:3000"
echo "  🔧 Backend:   http://localhost:3001"
echo "  🗄️  Database: localhost:5432"
echo ""
echo "Next steps:"
echo "  1. Open http://localhost:3000 in your browser"
echo "  2. Click 'Sign In' → 'Sign up'"
echo "  3. Create an account"
echo "  4. Click 'Load Sample Data' to see it in action"
echo ""
echo "Useful commands:"
echo "  📊 View logs:        docker-compose logs -f"
echo "  🔄 Restart:          docker-compose restart"
echo "  🛑 Stop:             docker-compose down"
echo "  🗑️  Reset all data:   docker-compose down -v"
echo ""
echo "For help, see QUICKSTART.md"
echo "=================================="
