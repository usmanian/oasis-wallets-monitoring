# System Architecture

## Overview

The Oasis Wallet Monitoring System is built as a microservices architecture with the following key principles:

- **Separation of Concerns**: Each service handles a specific domain
- **Scalability**: Services can be scaled independently
- **Resilience**: Failure in one service doesn't affect others
- **Real-Time**: WebSocket for live updates
- **Production-Ready**: Health checks, logging, error handling

## Services

### 1. Frontend (Next.js/React)

**Purpose**: User interface and visualization

**Technology**: Next.js 14, React 18, TypeScript, TailwindCSS

**Features**:
- Server-side rendering for performance
- Real-time updates via WebSocket
- Responsive design
- Chart visualizations

**Communication**:
- REST API calls to Backend API
- WebSocket connection for live updates

### 2. Backend API (NestJS)

**Purpose**: Main API server and business logic

**Technology**: NestJS, TypeScript, TypeORM, PostgreSQL

**Responsibilities**:
- REST API endpoints
- WebSocket gateway
- Authentication & authorization
- Transaction management
- Reconciliation orchestration
- Alert management
- File upload handling

**Modules**:
- Health: System health checks
- Auth: Authentication (JWT)
- Transactions: Casino & blockchain transactions
- Wallets: Wallet management
- Reconciliation: Reconciliation logic
- Alerts: Alert management
- Uploads: CSV file processing
- Analytics: Dashboard data
- WebSocket: Real-time communication

### 3. Blockchain Monitor Service

**Purpose**: Monitor blockchain networks for wallet transactions

**Technology**: Node.js, TypeScript, Ethers.js, Axios

**Process Flow**:
1. Fetch active wallets from database
2. Query blockchain APIs (Etherscan, BSCScan, etc.)
3. Detect new transactions
4. Store in blockchain_transactions table
5. Emit event via Redis
6. Trigger WebSocket update

**Supported Networks**:
- Ethereum (ETH, ERC-20 tokens)
- Bitcoin (BTC)
- Binance Smart Chain (BNB, BEP-20)
- Polygon (MATIC, tokens)
- Tron (TRX, TRC-20)
- Avalanche (AVAX)
- Arbitrum (Layer 2)
- Optimism (Layer 2)

**Configuration**:
- Poll interval: 30 seconds (configurable)
- Confirmation threshold: 3 blocks (configurable)
- Retry logic for API failures

### 4. Platform Sync Service

**Purpose**: Sync transactions from casino platform

**Technology**: Node.js, TypeScript, PostgreSQL

**Data Sources**:
1. **Direct Database Connection**:
   - Read-only connection to casino DB
   - Periodic sync (every 5 minutes)
   - Incremental updates only

2. **CSV Upload**:
   - Manual file upload via dashboard
   - Validation and parsing
   - Batch insertion

**Process**:
1. Fetch new transactions from source
2. Validate data format
3. Insert into casino_transactions table
4. Emit sync completion event
5. Trigger reconciliation check

### 5. Reconciliation Engine

**Purpose**: Match casino transactions with blockchain confirmations

**Technology**: Node.js, TypeScript, PostgreSQL

**Matching Algorithm**:
1. Find unreconciled transactions
2. For each casino transaction:
   - Search blockchain transactions by wallet address
   - Match on:
     - Amount (within tolerance)
     - Timestamp (within time window)
     - Currency
   - Calculate match score
3. Create reconciliation record
4. Update transaction statuses

**Matching Rules**:
- Time window: 1 hour (configurable)
- Amount tolerance: 0.01 (1%, configurable)
- Exact wallet address match required

**Statuses**:
- `PENDING`: Waiting for blockchain confirmation
- `MATCHED`: Successfully reconciled
- `MISMATCHED`: Amount/timing discrepancy
- `MISSING_BLOCKCHAIN`: Casino tx, no blockchain tx
- `MISSING_CASINO`: Blockchain tx, no casino record
- `MANUAL_REVIEW`: Requires human intervention

**Interval**: Runs every minute

### 6. Alert Service

**Purpose**: Generate and send alerts for important events

**Technology**: Node.js, TypeScript, Nodemailer, Telegram Bot API

**Alert Types**:
- Large deposits (>$10,000)
- Large withdrawals (>$5,000)
- Reconciliation mismatches
- Missing transactions
- Confirmation delays
- Suspicious activity patterns

**Notification Channels**:
1. **Email**: via SMTP (Gmail, SendGrid, etc.)
2. **Telegram**: via Bot API
3. **In-App**: via WebSocket to dashboard
4. **Slack**: (future enhancement)

**Process**:
1. Listen for events via Redis
2. Evaluate alert rules
3. Create alert record
4. Send notifications via configured channels
5. Log notification delivery

## Database (PostgreSQL + TimescaleDB)

**Technology**: PostgreSQL 15 with TimescaleDB extension

**Purpose**:
- Transaction storage
- Time-series data management
- Relational data integrity

**Key Tables**:

1. **players**: Casino players
2. **player_wallets**: Crypto wallets to monitor
3. **casino_transactions**: Deposits/withdrawals from casino
4. **blockchain_transactions**: On-chain transactions
5. **reconciliation_results**: Matching results
6. **alerts**: System alerts
7. **notification_logs**: Notification delivery log
8. **audit_logs**: System audit trail
9. **csv_uploads**: Upload history

**TimescaleDB Benefits**:
- Optimized time-series queries
- Automatic partitioning
- Efficient data retention
- Fast aggregations

**Indexes**:
- Wallet address lookups
- Transaction status queries
- Time-range searches
- Currency filtering

## Cache & Queue (Redis)

**Technology**: Redis 7

**Use Cases**:

1. **Job Queue** (Bull):
   - Background task processing
   - Retry logic
   - Priority queuing
   - Rate limiting

2. **Caching**:
   - Blockchain API responses
   - Frequent database queries
   - Session data

3. **Pub/Sub**:
   - Inter-service communication
   - WebSocket broadcasting
   - Event streaming

**Queues**:
- `blockchain-monitoring`: Wallet check jobs
- `transaction-sync`: Platform sync jobs
- `reconciliation`: Reconciliation jobs
- `alerts`: Alert processing jobs

## Reverse Proxy (NGINX)

**Technology**: NGINX

**Purpose**:
- Single entry point
- Load balancing
- SSL termination
- Static file serving
- Request routing

**Routes**:
- `/` → Frontend (Next.js)
- `/api` → Backend API
- `/socket.io` → WebSocket (Backend)

**Features**:
- Gzip compression
- Request buffering
- Timeout handling
- WebSocket upgrade support

## Communication Patterns

### 1. Request-Response (REST)
```
Frontend → NGINX → Backend API → Database
              ↓
         Response
```

### 2. Real-Time Updates (WebSocket)
```
Service → Redis Pub → Backend WebSocket Gateway → Frontend
```

### 3. Background Jobs (Queue)
```
Service → Redis Queue → Worker → Database → Event
```

### 4. Event-Driven (Pub/Sub)
```
Service A → Redis Pub → [Service B, Service C, ...]
```

## Data Flow Examples

### Deposit Flow

1. Player makes deposit on casino platform
2. **Platform Sync** detects new transaction
3. Inserts into `casino_transactions` table
4. Emits `transaction:new` event
5. **WebSocket Gateway** broadcasts to dashboard
6. **Blockchain Monitor** checks wallet
7. Detects on-chain transaction
8. Inserts into `blockchain_transactions`
9. **Reconciliation Engine** matches transactions
10. Creates `reconciliation_result`
11. Updates transaction statuses
12. **Alert Service** checks if large deposit
13. Sends email/Telegram notification

### Manual CSV Upload Flow

1. User uploads CSV in dashboard
2. **Backend API** receives file
3. Validates format
4. Creates `csv_upload` record
5. **Platform Sync** processes rows
6. Inserts valid transactions
7. Logs errors for invalid rows
8. Updates `csv_upload` status
9. Returns summary to user

## Security Considerations

1. **Authentication**: JWT tokens
2. **Database Access**: Read-only user for casino DB
3. **API Keys**: Environment variables only
4. **Network**: Docker internal network
5. **HTTPS**: NGINX SSL termination
6. **Secrets**: Never committed to git
7. **SQL Injection**: Parameterized queries
8. **Rate Limiting**: Redis-based throttling

## Monitoring & Observability

1. **Health Checks**: Each service exposes `/health`
2. **Logging**: Structured JSON logs
3. **Metrics**: Database query performance
4. **Alerts**: System-level alerts for failures
5. **Audit Trail**: All important actions logged

## Scalability

**Horizontal Scaling**:
- Add more Blockchain Monitor instances
- Multiple Reconciliation Engine workers
- Load-balanced Backend API instances

**Vertical Scaling**:
- Increase database resources
- Redis memory for caching
- Worker processes per service

**Database Optimization**:
- Partitioning by time
- Archive old data
- Read replicas
- Connection pooling

## Deployment

**Development**:
```bash
docker-compose up
```

**Production**:
- Managed PostgreSQL (AWS RDS, Azure Database)
- Managed Redis (ElastiCache, Azure Cache)
- Container orchestration (Kubernetes, ECS)
- CDN for frontend assets
- Load balancer for API instances

## Future Enhancements

1. **Kafka**: Replace Redis for event streaming
2. **GraphQL**: Alternative to REST API
3. **gRPC**: Inter-service communication
4. **Prometheus**: Metrics collection
5. **Grafana**: Monitoring dashboards
6. **ELK Stack**: Centralized logging
7. **Kubernetes**: Container orchestration

---

This architecture provides a solid foundation for a production-grade wallet monitoring system with room for growth and enhancement.
