#!/bin/bash

echo "🔄 Resetting Oasis Wallet Monitoring System..."
echo "⚠️  This will remove all data and containers!"
read -p "Are you sure? (y/N): " -n 1 -r
echo

if [[ $REPLY =~ ^[Yy]$ ]]; then
    docker-compose down -v
    echo "✅ System reset successfully!"
else
    echo "❌ Reset cancelled"
fi
