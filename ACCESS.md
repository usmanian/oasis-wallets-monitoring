# 🚀 Oasis Wallet Monitoring System - Access Guide

## ✅ System is Running!

All Docker containers are now up and running. The backend and frontend are installing dependencies and will be ready in about 2-3 minutes.

## 🌐 Access URLs

### Main Dashboard
**Frontend**: http://localhost:3000
- Modern React dashboard
- Real-time transaction monitoring
- Wallet management
- Alert system
- Analytics and reports

### Backend API
**API Server**: http://localhost:4000
- REST API endpoints
- WebSocket for real-time updates

**API Documentation**: http://localhost:4000/api/docs
- Interactive Swagger documentation
- Test all endpoints
- View request/response schemas

### Database
**PostgreSQL**: localhost:54320
```bash
# Connect via psql
psql -h localhost -p 54320 -U oasis_user -d oasis_wallets
# Password: change_this_password
```

**pgAdmin or any PostgreSQL client**:
- Host: localhost
- Port: 54320
- Database: oasis_wallets
- User: oasis_user
- Password: change_this_password

## 📊 Sample Data Loaded

The system comes with test data:
- ✅ 3 Players (john_doe, jane_smith, bob_wilson)
- ✅ 6 Wallets (Ethereum, Bitcoin, BSC, Polygon)
- ✅ 4 Casino Transactions
- ✅ 3 Blockchain Transactions
- ✅ 2 Reconciliations
- ✅ 2 Active Alerts

## ⏱️ Startup Progress

### Currently Running:
- ✅ PostgreSQL + TimescaleDB (healthy)
- ✅ Redis (healthy)
- ⏳ Backend API (installing npm packages... ~2-3 minutes)
- ⏳ Frontend (installing npm packages... ~2-3 minutes)
- ⏳ Blockchain Monitor (installing... ~2 minutes)

### Check Progress:
```bash
# Watch all logs
docker-compose -f docker-compose.unified.yml logs -f

# Backend only
docker logs -f oasis-backend-api

# Frontend only
docker logs -f oasis-frontend

# Check if services are responding
curl http://localhost:4000/api/v1/health
```

## 🎯 What to Test

### 1. Dashboard (http://localhost:3000)
Once ready, you'll see:
- Real-time statistics
- Transaction table with sample data
- Active alerts
- Wallet management
- CSV upload functionality

### 2. API Endpoints (http://localhost:4000/api/docs)
Test these endpoints:
- GET /api/v1/health - System health check
- GET /api/v1/transactions/casino - List casino transactions
- GET /api/v1/transactions/blockchain - List blockchain transactions
- GET /api/v1/wallets - List all wallets
- GET /api/v1/reconciliation/stats - Reconciliation statistics
- GET /api/v1/alerts/active - Active alerts

### 3. Real-Time Features
- WebSocket connection status (green dot in dashboard)
- Live transaction updates
- Real-time alerts

## 🛠️ Useful Commands

### View Logs
```bash
# All services
docker-compose -f docker-compose.unified.yml logs -f

# Specific service
docker logs -f oasis-backend-api
docker logs -f oasis-frontend
docker logs -f oasis-postgres
```

### Restart Services
```bash
# Restart all
docker-compose -f docker-compose.unified.yml restart

# Restart specific service
docker restart oasis-backend-api
docker restart oasis-frontend
```

### Stop System
```bash
docker-compose -f docker-compose.unified.yml down

# Stop and remove volumes (clean slate)
docker-compose -f docker-compose.unified.yml down -v
```

### Start System Again
```bash
docker-compose -f docker-compose.unified.yml up -d
```

## 🔍 Troubleshooting

### Frontend not loading?
```bash
# Check if npm install finished
docker logs oasis-frontend | grep "ready"

# If stuck, restart
docker restart oasis-frontend
```

### Backend API not responding?
```bash
# Check logs for errors
docker logs oasis-backend-api

# Check if port 4000 is accessible
curl http://localhost:4000/api/v1/health

# Restart if needed
docker restart oasis-backend-api
```

### Database connection issues?
```bash
# Check database is healthy
docker ps | grep oasis-postgres

# View database logs
docker logs oasis-postgres

# Test connection
docker exec oasis-postgres pg_isready -U oasis_user
```

## 📝 Next Steps

1. **Wait 2-3 minutes** for npm installations to complete
2. **Open http://localhost:3000** to see the dashboard
3. **Explore sample data** in the dashboard
4. **Test API endpoints** at http://localhost:4000/api/docs
5. **Monitor real-time updates** via WebSocket

## 🎉 You're All Set!

The system is now running locally on Docker. Once the npm installations complete, you'll have a fully functional crypto wallet monitoring system with a beautiful dashboard, comprehensive API, and real-time features!

**Estimated time to full readiness**: 2-3 minutes from now.
