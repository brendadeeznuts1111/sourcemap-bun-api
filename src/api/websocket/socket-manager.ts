/**
 * WebSocket Manager for Real-Time Betting Communications
 * Enterprise-grade WebSocket connection management
 */

import { logger } from '../utils/logger';

export interface WebSocketClient {
  id: string;
  userId?: string;
  subscriptions: Set<string>;
  lastActivity: Date;
  isAlive: boolean;
}

export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: Date;
  userId?: string;
}

export class SocketManager {
  private clients: Map<string, WebSocketClient> = new Map();
  private heartbeatInterval?: Timer;
  private readonly HEARTBEAT_INTERVAL = 30000; // 30 seconds
  private readonly CLIENT_TIMEOUT = 60000; // 60 seconds

  constructor() {
    this.startHeartbeat();
  }

  /**
   * Add a new WebSocket client
   */
  addClient(wsId: string, userId?: string): void {
    const client: WebSocketClient = {
      id: wsId,
      userId,
      subscriptions: new Set(),
      lastActivity: new Date(),
      isAlive: true
    };

    this.clients.set(wsId, client);
    logger.info(`WebSocket client added: ${wsId}`, { userId });
  }

  /**
   * Remove a WebSocket client
   */
  removeClient(wsId: string): void {
    const client = this.clients.get(wsId);
    if (client) {
      logger.info(`WebSocket client removed: ${wsId}`, { userId: client.userId });
      this.clients.delete(wsId);
    }
  }

  /**
   * Update client activity timestamp
   */
  updateActivity(wsId: string): void {
    const client = this.clients.get(wsId);
    if (client) {
      client.lastActivity = new Date();
      client.isAlive = true;
    }
  }

  /**
   * Subscribe client to a channel
   */
  subscribe(wsId: string, channel: string): void {
    const client = this.clients.get(wsId);
    if (client) {
      client.subscriptions.add(channel);
      logger.debug(`Client ${wsId} subscribed to ${channel}`);
    }
  }

  /**
   * Unsubscribe client from a channel
   */
  unsubscribe(wsId: string, channel: string): void {
    const client = this.clients.get(wsId);
    if (client) {
      client.subscriptions.delete(channel);
      logger.debug(`Client ${wsId} unsubscribed from ${channel}`);
    }
  }

  /**
   * Get all clients subscribed to a channel
   */
  getChannelSubscribers(channel: string): WebSocketClient[] {
    return Array.from(this.clients.values())
      .filter(client => client.subscriptions.has(channel));
  }

  /**
   * Broadcast message to all subscribers of a channel
   */
  broadcastToChannel(channel: string, message: WebSocketMessage): void {
    const subscribers = this.getChannelSubscribers(channel);
    logger.debug(`Broadcasting to ${subscribers.length} clients on channel ${channel}`);

    // In a real implementation, this would send messages via WebSocket
    // For now, just log the broadcast intent
    subscribers.forEach(client => {
      logger.debug(`Would send message to client ${client.id}:`, message);
    });
  }

  /**
   * Send message to specific client
   */
  sendToClient(wsId: string, message: WebSocketMessage): void {
    const client = this.clients.get(wsId);
    if (client) {
      logger.debug(`Would send direct message to client ${wsId}:`, message);
      // In a real implementation, this would send via WebSocket
    }
  }

  /**
   * Get connection statistics
   */
  getStats(): {
    totalClients: number;
    activeClients: number;
    totalSubscriptions: number;
  } {
    const activeClients = Array.from(this.clients.values())
      .filter(client => client.isAlive).length;

    const totalSubscriptions = Array.from(this.clients.values())
      .reduce((sum, client) => sum + client.subscriptions.size, 0);

    return {
      totalClients: this.clients.size,
      activeClients,
      totalSubscriptions
    };
  }

  /**
   * Start heartbeat monitoring
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      const now = new Date();
      const timeoutThreshold = new Date(now.getTime() - this.CLIENT_TIMEOUT);

      for (const [wsId, client] of this.clients) {
        if (client.lastActivity < timeoutThreshold) {
          logger.warn(`WebSocket client ${wsId} timed out`);
          client.isAlive = false;
          // In a real implementation, close the WebSocket connection
        }
      }
    }, this.HEARTBEAT_INTERVAL);
  }

  /**
   * Stop heartbeat monitoring
   */
  stop(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = undefined;
    }
  }
}

// Export singleton instance
export const socketManager = new SocketManager();