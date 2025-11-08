# Oasis Wallet Monitoring System - Setup Guide

## Step-by-Step Setup Instructions

### Step 1: System Requirements

Ensure you have:
- Docker Desktop installed (for Mac/Windows) or Docker Engine (for Linux)
- At least 4GB RAM available
- 10GB free disk space
- Internet connection for downloading images

### Step 2: Initial Configuration

1. **Create environment file**
```bash
cp .env.example .env
```

2. **Edit .env file** with your favorite editor:
```bash
nano .env
# or
code .env
```

3. **Minimum required configuration**:
```env
# Database (change password!)
POSTGRES_PASSWORD=your_secure_password_here

# JWT Secret (generate random string)
JWT_SECRET=your_random_jwt_secret_at_least_32_chars

# Email (if you want notifications)
EMAIL_ENABLED=true
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_gmail_app_password
EMAIL_TO=admin@yourcompany.com
```

### Step 3: Get Blockchain API Keys

Get FREE API keys (takes 5 minutes):

1. **Etherscan (for Ethereum & USDT-ERC20)**
   - Go to: https://etherscan.io/myapikey
   - Sign up free
   - Create API key
   - Add to .env: `ETHERSCAN_API_KEY=your_key`

2. **BSCScan (for Binance Smart Chain & BNB)**
   - Go to: https://bscscan.com/myapikey
   - Sign up free
   - Create API key
   - Add to .env: `BSCSCAN_API_KEY=your_key`

3. **Polygonscan (for Polygon & MATIC)**
   - Go to: https://polygonscan.com/myapikey
   - Sign up free
   - Create API key
   - Add to .env: `POLYGONSCAN_API_KEY=your_key`

*Note: You only need API keys for chains you plan to monitor.*

### Step 4: Start the System

```bash
npm start
```

This will:
- Pull Docker images (first time only, ~5-10 minutes)
- Start all services
- Initialize the database
- Start monitoring

### Step 5: Access the Dashboard

Open your browser to:
- **Dashboard**: http://localhost:3000
- **API**: http://localhost:4000
- **API Docs**: http://localhost:4000/api/docs

### Step 6: Add Your First Wallet

1. Navigate to "Wallets" in the dashboard
2. Click "Add Wallet"
3. Fill in:
   - Player ID (your casino's player identifier)
   - Wallet Address (crypto wallet to monitor)
   - Blockchain (ethereum, bitcoin, bsc, etc.)
   - Currency (ETH, BTC, USDT, etc.)
4. Click Save

The system will immediately start monitoring this wallet!

### Step 7: Test with Sample Data

The database comes with sample data. Check:
- Dashboard for overview
- Transactions page for sample transactions
- Alerts page for sample alerts

## Optional: Casino Database Integration

If you want to sync directly from your casino database:

1. Create a **read-only** database user in your casino DB:
```sql
CREATE USER oasis_readonly WITH PASSWORD 'secure_password';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO oasis_readonly;
```

2. Update .env:
```env
CASINO_DB_ENABLED=true
CASINO_DB_HOST=your-casino-db-hostname
CASINO_DB_PORT=5432
CASINO_DB_USER=oasis_readonly
CASINO_DB_PASSWORD=secure_password
CASINO_DB_NAME=your_casino_database
```

3. Restart the platform-sync service:
```bash
docker-compose restart platform-sync
```

## Optional: Telegram Notifications

1. **Create a Telegram Bot**:
   - Open Telegram and search for @BotFather
   - Send `/newbot`
   - Follow instructions to name your bot
   - Save the bot token

2. **Get Your Chat ID**:
   - Search for @userinfobot in Telegram
   - Send `/start`
   - Copy your user ID

3. **Update .env**:
```env
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_CHAT_ID=your_chat_id
```

4. **Test it**:
   - Restart alert-service: `docker-compose restart alert-service`
   - Create a large transaction (>$10,000 equivalent)
   - You should receive a Telegram message!

## Verification Checklist

After setup, verify:

- [ ] Dashboard loads at http://localhost:3000
- [ ] API responds at http://localhost:4000/api/v1/health
- [ ] Database has sample data (check Transactions page)
- [ ] WebSocket connection shows "Connected" in dashboard
- [ ] Blockchain monitor is running: `docker-compose logs blockchain-monitor`
- [ ] No errors in logs: `npm run logs`

## Common Issues

### Issue: "Cannot connect to database"
**Solution**:
```bash
# Wait for database to fully start (takes 30 seconds)
docker-compose logs postgres

# If still failing, restart
docker-compose restart postgres
```

### Issue: "Frontend not loading"
**Solution**:
```bash
# Check frontend logs
docker-compose logs frontend

# Rebuild frontend
docker-compose build frontend
docker-compose restart frontend
```

### Issue: "Blockchain monitor not finding transactions"
**Solution**:
- Verify API keys are correct in .env
- Check rate limits (free tiers have limits)
- Ensure wallet address is correctly formatted
- View logs: `docker-compose logs blockchain-monitor`

### Issue: "Port already in use"
**Solution**:
```bash
# Stop conflicting services or change ports in docker-compose.yml
# Example: Change frontend port from 3000:3000 to 3001:3000
```

## Next Steps

1. **Add your real wallets** to monitor
2. **Upload CSV** with historical transactions (Upload CSV page)
3. **Configure alert thresholds** in .env
4. **Set up email** notifications for your team
5. **Run reconciliation** to match existing transactions

## Getting Help

- View logs: `npm run logs`
- Check health: http://localhost:4000/api/v1/health/detailed
- API documentation: http://localhost:4000/api/docs

For support: [Your support contact]

---

Setup complete! You're now monitoring crypto wallets in real-time.
