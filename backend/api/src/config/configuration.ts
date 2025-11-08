export default () => ({
  app: {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.API_PORT, 10) || 4000,
  },
  database: {
    url: process.env.DATABASE_URL,
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT, 10) || 5432,
    username: process.env.POSTGRES_USER || 'oasis_user',
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB || 'oasis_wallets',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    url: process.env.REDIS_URL,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'change-me-in-production',
    expiresIn: process.env.JWT_EXPIRATION || '24h',
  },
  blockchain: {
    etherscan: process.env.ETHERSCAN_API_KEY,
    bscscan: process.env.BSCSCAN_API_KEY,
    polygonscan: process.env.POLYGONSCAN_API_KEY,
    trongrid: process.env.TRONGRID_API_KEY,
    snowtrace: process.env.SNOWTRACE_API_KEY,
    arbiscan: process.env.ARBISCAN_API_KEY,
    optimism: process.env.OPTIMISM_ETHERSCAN_API_KEY,
    pollInterval: parseInt(process.env.BLOCKCHAIN_POLL_INTERVAL, 10) || 30000,
    confirmationThreshold: parseInt(process.env.BLOCKCHAIN_CONFIRMATION_THRESHOLD, 10) || 3,
  },
  reconciliation: {
    timeWindow: parseInt(process.env.RECONCILIATION_TIME_WINDOW, 10) || 3600000,
    amountTolerance: parseFloat(process.env.RECONCILIATION_AMOUNT_TOLERANCE) || 0.01,
    autoMatch: process.env.RECONCILIATION_AUTO_MATCH === 'true',
    interval: parseInt(process.env.RECONCILIATION_INTERVAL, 10) || 60000,
  },
  alerts: {
    email: {
      enabled: process.env.EMAIL_ENABLED === 'true',
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT, 10) || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      user: process.env.EMAIL_USER,
      password: process.env.EMAIL_PASSWORD,
      from: process.env.EMAIL_FROM,
      to: process.env.EMAIL_TO,
    },
    telegram: {
      enabled: process.env.TELEGRAM_ENABLED === 'true',
      botToken: process.env.TELEGRAM_BOT_TOKEN,
      chatId: process.env.TELEGRAM_CHAT_ID,
    },
    thresholds: {
      largeDeposit: parseFloat(process.env.ALERT_LARGE_DEPOSIT_THRESHOLD) || 10000,
      largeWithdrawal: parseFloat(process.env.ALERT_LARGE_WITHDRAWAL_THRESHOLD) || 5000,
    },
  },
  upload: {
    maxFileSize: parseInt(process.env.UPLOAD_MAX_FILE_SIZE, 10) || 10485760,
    allowedExtensions: (process.env.UPLOAD_ALLOWED_EXTENSIONS || '.csv,.xlsx').split(','),
    dir: process.env.UPLOAD_DIR || './uploads',
  },
});
