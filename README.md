# Oasis Wallet Monitoring System

A comprehensive, production-ready cryptocurrency wallet monitoring and reconciliation system designed for crypto casino platforms. Monitor deposits and withdrawals across multiple blockchain networks, automatically reconcile transactions, and receive real-time alerts.

## Features

### Core Capabilities
- **Multi-Chain Blockchain Monitoring**: Support for Ethereum, Bitcoin, Binance Smart Chain, Polygon, Tron, Avalanche, Arbitrum, Optimism, and Base
- **Real-Time Transaction Tracking**: Live monitoring of wallet transactions with WebSocket updates
- **Intelligent Reconciliation Engine**: Automatic matching of casino platform transactions with blockchain confirmations
- **Dual Data Sources**: Direct database access + manual CSV upload functionality
- **Smart Alert System**: Configurable alerts via Email, Telegram, and (future) Slack
- **Live Dashboard**: Sophisticated React-based UI with real-time updates
- **Multi-Currency Support**: BTC, ETH, BNB, USDT, USDC, MATIC, TRX, AVAX, DAI, BUSD

### Technical Highlights
- **Microservices Architecture**: Independently scalable services
- **Docker Deployment**: Complete containerized setup
- **Production-Ready**: Health checks, logging, error handling
- **Time-Series Database**: TimescaleDB for efficient transaction storage
- **Queue Management**: Bull + Redis for background job processing
- **REST API + WebSocket**: Real-time and request-response patterns
- **TypeScript Throughout**: Type-safe development

## Architecture

```
┌─────────────┐
│   NGINX     │  Reverse Proxy / Load Balancer
│  (Port 80)  │
└──────┬──────┘
       │
       ├──────────────────────┬──────────────────────┐
       │                      │                      │
┌──────▼────────┐   ┌────────▼────────┐   ┌────────▼────────┐
│   Frontend    │   │  Backend API    │   │   PostgreSQL    │
│   (Next.js)   │   │   (NestJS)      │   │  + TimescaleDB  │
│   Port 3000   │   │   Port 4000     │   │   Port 5432     │
└───────────────┘   └────────┬────────┘   └─────────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
    ┌─────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐
    │ Blockchain │   │  Platform   │   │Reconcilia-  │
    │  Monitor   │   │    Sync     │   │tion Engine  │
    └────────────┘   └─────────────┘   └─────────────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
                      ┌──────▼──────┐
                      │    Redis    │
                      │  Port 6379  │
                      └─────────────┘
```

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development)
- Git

### Installation

1. **Clone the repository**
```bash
cd "Oasis Wallets Monitoring System"
```

2. **Set up environment variables**
```bash
npm run setup
# This creates .env from .env.example
```

3. **Configure your .env file**
```bash
# Edit .env and update:
# - Database credentials
# - Blockchain API keys (Etherscan, BSCScan, etc.)
# - Email SMTP settings
# - Telegram bot token (optional)
# - Casino database connection (if using direct DB access)
```

4. **Start the system**
```bash
npm start
# or
./scripts/start.sh
```

5. **Access the dashboard**
- Dashboard: http://localhost:3000
- API: http://localhost:4000
- API Documentation: http://localhost:4000/api/docs

## Configuration

### Blockchain API Keys

Get free API keys from:
- **Ethereum**: https://etherscan.io/apis
- **BSC**: https://bscscan.com/apis
- **Polygon**: https://polygonscan.com/apis
- **Tron**: https://www.trongrid.io/
- **Avalanche**: https://snowtrace.io/apis
- **Arbitrum**: https://arbiscan.io/apis
- **Optimism**: https://optimistic.etherscan.io/apis

### Email Notifications

Update in `.env`:
```env
EMAIL_ENABLED=true
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_TO=admin@example.com
```

For Gmail, create an [App Password](https://support.google.com/accounts/answer/185833).

### Telegram Notifications

1. Create a bot via [@BotFather](https://t.me/botfather)
2. Get your chat ID from [@userinfobot](https://t.me/userinfobot)
3. Update `.env`:
```env
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_CHAT_ID=your-chat-id
```

### Casino Database Connection

To sync directly from your casino database:
```env
CASINO_DB_ENABLED=true
CASINO_DB_HOST=your-casino-db-host
CASINO_DB_PORT=5432
CASINO_DB_USER=readonly_user
CASINO_DB_PASSWORD=readonly_password
CASINO_DB_NAME=casino_db
CASINO_SYNC_INTERVAL=300000  # 5 minutes
```

## Usage

### Manual CSV Upload

1. Navigate to "Upload CSV" in the dashboard
2. Format your CSV with columns:
   - `player_id`, `wallet_address`, `transaction_type` (deposit/withdrawal)
   - `amount`, `currency`, `blockchain`, `timestamp`
3. Upload and the system will process automatically

### Running Reconciliation

Reconciliation runs automatically every minute. To trigger manually:
- Click "Run Reconciliation" in the dashboard, or
- Call API: `POST /api/v1/reconciliation/run`

### Monitoring Wallets

1. Add wallets via the dashboard or API
2. The blockchain monitor checks for new transactions every 30 seconds
3. Transactions appear in real-time via WebSocket

### Managing Alerts

- View active alerts in the dashboard
- Acknowledge alerts to mark as seen
- Resolve alerts once addressed
- Configure thresholds in `.env`:
```env
ALERT_LARGE_DEPOSIT_THRESHOLD=10000
ALERT_LARGE_WITHDRAWAL_THRESHOLD=5000
```

## API Documentation

Full API documentation available at: http://localhost:4000/api/docs

### Key Endpoints

#### Transactions
- `GET /api/v1/transactions/casino` - List casino transactions
- `GET /api/v1/transactions/blockchain` - List blockchain transactions
- `POST /api/v1/transactions/casino` - Create transaction manually

#### Wallets
- `GET /api/v1/wallets` - List all wallets
- `POST /api/v1/wallets` - Add new wallet
- `GET /api/v1/wallets/address/:address` - Search by address

#### Reconciliation
- `GET /api/v1/reconciliation` - Get reconciliation results
- `GET /api/v1/reconciliation/stats` - Get statistics
- `POST /api/v1/reconciliation/run` - Run reconciliation manually

#### Alerts
- `GET /api/v1/alerts/active` - Get active alerts
- `PATCH /api/v1/alerts/:id/acknowledge` - Acknowledge alert
- `PATCH /api/v1/alerts/:id/resolve` - Resolve alert

## Development

### Running Locally

```bash
# Backend API
cd backend/api
npm install
npm run start:dev

# Frontend
cd frontend
npm install
npm run dev

# Microservices (similar pattern)
cd backend/blockchain-monitor
npm install
npm run start:dev
```

### Database Migrations

```bash
docker-compose exec backend-api npm run migration:run
```

### Viewing Logs

```bash
# All services
npm run logs

# Specific service
npm run logs:api
npm run logs:blockchain
npm run logs:reconciliation
```

## Docker Commands

```bash
# Start system
npm start
docker-compose up -d

# Stop system
npm run stop
docker-compose down

# Rebuild containers
npm run build
docker-compose build --no-cache

# View logs
npm run logs
docker-compose logs -f

# Check health
npm run health
docker-compose ps
```

## Database Schema

Key tables:
- `players` - Casino players
- `player_wallets` - Cryptocurrency wallets
- `casino_transactions` - Transactions from casino platform
- `blockchain_transactions` - Transactions from blockchain
- `reconciliation_results` - Matching results
- `alerts` - System alerts
- `audit_logs` - Audit trail

## Monitoring & Maintenance

### Health Checks

- API Health: http://localhost:4000/api/v1/health
- Detailed Health: http://localhost:4000/api/v1/health/detailed

### Performance Tuning

Adjust in `.env`:
```env
BLOCKCHAIN_POLL_INTERVAL=30000      # How often to check blockchain
RECONCILIATION_INTERVAL=60000       # How often to run reconciliation
CASINO_SYNC_INTERVAL=300000         # How often to sync casino DB
```

### Backup

```bash
# Database backup
docker-compose exec postgres pg_dump -U oasis_user oasis_wallets > backup.sql

# Restore
docker-compose exec -T postgres psql -U oasis_user oasis_wallets < backup.sql
```

## Troubleshooting

### Database connection issues
```bash
# Check database is running
docker-compose ps postgres

# View database logs
docker-compose logs postgres
```

### Blockchain API rate limits
- Free API tiers have rate limits
- Consider upgrading to paid plans for production
- Adjust `BLOCKCHAIN_POLL_INTERVAL` to reduce frequency

### WebSocket not connecting
- Ensure backend-api is running: `docker-compose ps backend-api`
- Check CORS settings in backend
- Verify `NEXT_PUBLIC_WS_URL` in frontend .env

## Production Deployment

### Security Checklist
- [ ] Change all default passwords
- [ ] Use strong JWT_SECRET
- [ ] Enable HTTPS (update nginx.conf)
- [ ] Set up database backups
- [ ] Configure firewall rules
- [ ] Use read-only database user for casino DB
- [ ] Enable rate limiting
- [ ] Set up monitoring/logging
- [ ] Review and update CORS settings

### Scaling
- Backend services can be scaled independently
- Use managed PostgreSQL for better performance
- Consider Redis Cluster for high availability
- Add load balancer for multiple API instances

## Roadmap

- [ ] Slack integration for alerts
- [ ] Advanced analytics and reporting
- [ ] Machine learning for suspicious activity detection
- [ ] Mobile app
- [ ] Multi-tenant support
- [ ] Enhanced CSV parsing with more formats
- [ ] Blockchain event subscriptions (webhooks)
- [ ] Custom reconciliation rules engine

## Contributing

This is a proprietary system. For issues or feature requests, contact the development team.

## License

Proprietary - All Rights Reserved

## Support

For support, email support@oasis.com or create an issue in the repository.

---

Built with ❤️ for Oasis Casino Platform
