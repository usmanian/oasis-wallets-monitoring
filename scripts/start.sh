#!/bin/bash

echo "🚀 Starting Oasis Wallet Monitoring System..."
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file. Please update it with your configuration."
    echo ""
fi

# Start Docker Compose
echo "🐳 Starting Docker containers..."
docker-compose up -d

echo ""
echo "✅ System started successfully!"
echo ""
echo "📊 Dashboard: http://localhost:3000"
echo "🔌 API: http://localhost:4000"
echo "📚 API Docs: http://localhost:4000/api/docs"
echo ""
echo "To view logs: npm run logs"
echo "To stop: npm run stop"
