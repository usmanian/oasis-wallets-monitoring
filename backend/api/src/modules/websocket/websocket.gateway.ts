import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { createClient } from 'redis';

@WebSocketGateway({ cors: true })
export class WebsocketGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
  @WebSocketServer()
  server: Server;

  private redisSubscriber: any;
  private redisClient: any;

  async afterInit() {
    console.log('🔌 WebSocket Gateway Initialized');
    await this.setupRedisSubscriptions();
  }

  async setupRedisSubscriptions() {
    try {
      // Create Redis subscriber client
      this.redisSubscriber = createClient({
        url: process.env.REDIS_URL || 'redis://redis:6379',
      });

      this.redisClient = createClient({
        url: process.env.REDIS_URL || 'redis://redis:6379',
      });

      await this.redisSubscriber.connect();
      await this.redisClient.connect();

      console.log('✅ Redis clients connected for WebSocket events');

      // Subscribe to blockchain transaction events
      await this.redisSubscriber.subscribe('blockchain:new-transaction', (message: string) => {
        try {
          const event = JSON.parse(message);
          console.log('📡 Broadcasting blockchain transaction event');
          this.server.emit('transaction:new', event.data);
        } catch (error) {
          console.error('Error processing blockchain transaction event:', error);
        }
      });

      // Subscribe to reconciliation events
      await this.redisSubscriber.subscribe('reconciliation:completed', (message: string) => {
        try {
          const event = JSON.parse(message);
          console.log('📡 Broadcasting reconciliation event');
          this.server.emit('reconciliation:update', event.data);
        } catch (error) {
          console.error('Error processing reconciliation event:', error);
        }
      });

      // Subscribe to alert events
      await this.redisSubscriber.subscribe('alerts:generated', (message: string) => {
        try {
          const event = JSON.parse(message);
          console.log('📡 Broadcasting alert event');
          this.server.emit('alert:new', event.data);
        } catch (error) {
          console.error('Error processing alert event:', error);
        }
      });

      console.log('📻 Subscribed to Redis channels:');
      console.log('   - blockchain:new-transaction');
      console.log('   - reconciliation:completed');
      console.log('   - alerts:generated');
    } catch (error) {
      console.error('❌ Error setting up Redis subscriptions:', error);
    }
  }

  handleConnection(client: Socket) {
    console.log(`🔗 Client connected: ${client.id}`);

    // Send current connection count
    const connectedClients = this.server.sockets.sockets.size;
    this.server.emit('stats:clients', { count: connectedClients });
  }

  handleDisconnect(client: Socket) {
    console.log(`🔌 Client disconnected: ${client.id}`);

    // Send updated connection count
    const connectedClients = this.server.sockets.sockets.size;
    this.server.emit('stats:clients', { count: connectedClients });
  }

  // Legacy methods (can be used for direct calls if needed)
  emitTransactionUpdate(data: any) {
    this.server.emit('transaction:update', data);
  }

  emitReconciliationUpdate(data: any) {
    this.server.emit('reconciliation:update', data);
  }

  emitAlert(data: any) {
    this.server.emit('alert:new', data);
  }
}
