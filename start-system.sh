#!/bin/bash

echo "🚀 Starting Oasis Wallet Monitoring System (Unified)"
echo "================================================"
echo ""

# Start services
echo "Starting Docker containers..."
docker-compose -f docker-compose.unified.yml up -d

echo ""
echo "⏳ Waiting for services to start..."
echo "   This may take 2-5 minutes on first run..."
echo ""

# Wait for database
echo "⏳ Waiting for database to be healthy..."
timeout=60
counter=0
until docker exec oasis-postgres pg_isready -U oasis_user > /dev/null 2>&1; do
    sleep 2
    counter=$((counter + 2))
    if [ $counter -ge $timeout ]; then
        echo "❌ Database failed to start within $timeout seconds"
        exit 1
    fi
    echo "   Waiting for database... (${counter}s)"
done
echo "✅ Database is ready!"

# Load schema and data if needed
echo "📦 Checking database schema..."
TABLE_COUNT=$(docker exec oasis-postgres psql -U oasis_user -d oasis_wallets -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')

if [ "$TABLE_COUNT" -lt "10" ]; then
    echo "📝 Loading database schema and sample data..."
    docker exec -i oasis-postgres psql -U oasis_user -d oasis_wallets < backend/database/init/01-init-database.sql > /dev/null 2>&1
    docker exec -i oasis-postgres psql -U oasis_user -d oasis_wallets < backend/database/init/02-seed-data.sql > /dev/null 2>&1
    echo "✅ Database initialized with sample data!"
else
    echo "✅ Database schema already exists"
fi

echo ""
echo "⏳ Waiting for backend API to start (this takes 1-2 minutes)..."
sleep 30

echo ""
echo "================================================"
echo "✅ System is starting up!"
echo "================================================"
echo ""
echo "📊 Access Points:"
echo "   Frontend Dashboard:  http://localhost:3000"
echo "   Backend API:         http://localhost:4000"
echo "   API Documentation:   http://localhost:4000/api/docs"
echo "   Database:            localhost:54320"
echo ""
echo "📝 View Logs:"
echo "   All services:  docker-compose -f docker-compose.unified.yml logs -f"
echo "   Backend only:  docker logs -f oasis-backend-api"
echo "   Frontend only: docker logs -f oasis-frontend"
echo ""
echo "🛑 Stop System:"
echo "   docker-compose -f docker-compose.unified.yml down"
echo ""
echo "⏳ Backend and Frontend are still installing dependencies..."
echo "   Check progress: docker logs -f oasis-backend-api"
echo "   Wait about 2 minutes, then visit http://localhost:3000"
echo ""
