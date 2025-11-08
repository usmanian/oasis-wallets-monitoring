# Quick Start - Oasis Wallet Monitoring System

## Get Started in 5 Minutes

### 1. Initial Setup (30 seconds)
```bash
# Copy environment file
npm run setup

# Edit .env and set minimum configuration:
# - POSTGRES_PASSWORD (change default!)
# - JWT_SECRET (random string)
```

### 2. Start System (2 minutes)
```bash
npm start
```

Wait for all services to start (you'll see "System started successfully!")

### 3. Access Dashboard (immediate)
Open browser: http://localhost:3000

### 4. Test with Sample Data (30 seconds)
The system includes sample data:
- 3 sample players
- 6 sample wallets
- 4 sample transactions
- 2 reconciliation matches
- 2 active alerts

Explore:
- Dashboard: Overview and stats
- Transactions: View sample transactions
- Wallets: See monitored wallets
- Alerts: Check active alerts

### 5. Add Your First Real Wallet (1 minute)
1. Click "Wallets" in sidebar
2. Click "Add Wallet"
3. Enter:
   - Player ID: `PLAYER001`
   - Wallet: Your crypto wallet address
   - Blockchain: `ethereum`
   - Currency: `ETH`
4. Save

The system starts monitoring immediately!

## Next Steps

### Get Blockchain API Keys (Optional but Recommended)

For production use, get free API keys:

1. **Etherscan**: https://etherscan.io/myapikey
2. **BSCScan**: https://bscscan.com/myapikey
3. **Polygonscan**: https://polygonscan.com/myapikey

Add to `.env`:
```env
ETHERSCAN_API_KEY=your_key_here
BSCSCAN_API_KEY=your_key_here
POLYGONSCAN_API_KEY=your_key_here
```

Restart: `npm restart`

### Enable Email Notifications

1. Get Gmail App Password: https://support.google.com/accounts/answer/185833
2. Update `.env`:
```env
EMAIL_ENABLED=true
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_TO=admin@yourcompany.com
```
3. Restart alert service: `docker-compose restart alert-service`

### Upload Historical Data

1. Navigate to "Upload CSV"
2. Use this format:
```csv
player_id,wallet_address,transaction_type,amount,currency,blockchain,timestamp
PLAYER001,0x742d35...,deposit,1.5,ETH,ethereum,2024-01-15T10:30:00Z
```
3. Upload and system processes automatically

## Essential Commands

```bash
npm start          # Start all services
npm stop           # Stop all services
npm restart        # Restart services
npm run logs       # View all logs
npm run health     # Check system status
```

## Verification Checklist

- [ ] Dashboard loads at http://localhost:3000
- [ ] Shows "Connected" status (green dot)
- [ ] Sample data visible
- [ ] Can add new wallet
- [ ] API docs accessible at http://localhost:4000/api/docs

## Need Help?

- **Setup Issues**: See `SETUP_GUIDE.md`
- **Architecture**: See `ARCHITECTURE.md`
- **Full Documentation**: See `README.md`

---

You're now monitoring crypto wallets in real-time! 🎉
