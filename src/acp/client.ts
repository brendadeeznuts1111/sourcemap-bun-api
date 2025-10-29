// [ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-CLIENT-01][v2.0][ACTIVE]

import WebSocket from 'ws';
import { ACPClient, ACPMessage, ACPResponse, Agent } from './types';
import { StandardACPMessage, ACPMessageFactory } from './message';

// [ACP][COMPONENT][INTERFACE][CORE][ACP-CLIENT-IFACE-01][v2.0][STABLE]

interface ACPClient {
  connect(serverUrl: string): Promise<void>;
  sendMessage(message: ACPMessage): Promise<ACPResponse>;
  disconnect(): Promise<void>;
}

// [ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-CLIENT-IMPL-01][v2.0][ACTIVE]

export class ACPClient implements ACPClient {
  private ws: WebSocket | null = null;
  private messageQueue: ACPMessage[] = [];
  private responseHandlers: Map<string, (response: ACPResponse) => void> = new Map();
  private messageListeners: ((message: ACPMessage) => void)[] = [];
  private responseListeners: ((response: ACPResponse) => void)[] = [];
  private reconnectTimer?: NodeJS.Timeout;
  private isReconnecting = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private baseReconnectDelay = 1000; // 1 second

  constructor(private agent: Agent) {}

  async connect(serverUrl: string): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(serverUrl);

        this.ws.onopen = () => {
          console.log(`[ACP] Client connected to ${serverUrl}`);
          this.reconnectAttempts = 0;
          this.isReconnecting = false;

          // Register this agent
          this.registerAgent().then(() => {
            this.processQueue();
            resolve();
          }).catch(reject);
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data.toString());

            // Check if it's a response or a message
            if (data.originalMessageId) {
              // It's a response
              const response: ACPResponse = data;
              this.handleResponse(response);
            } else {
              // It's a message
              const message: ACPMessage = data;
              this.handleMessage(message);
            }
          } catch (error) {
            console.error('[ACP] Failed to parse message:', error);
          }
        };

        this.ws.onclose = () => {
          console.log('[ACP] Client disconnected');
          this.agent.status = 'offline';
          this.attemptReconnection(serverUrl);
        };

        this.ws.onerror = (error) => {
          console.error('[ACP] Client error:', error);
          if (!this.isReconnecting) {
            reject(error);
          }
        };

        // Connection timeout
        setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            reject(new Error('Connection timeout'));
          }
        }, 10000);

      } catch (error) {
        reject(error);
      }
    });
  }

  async disconnect(): Promise<void> {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.messageQueue = [];
    this.responseHandlers.clear();
    this.agent.status = 'offline';
  }

  async sendMessage(message: ACPMessage): Promise<ACPResponse> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      // Queue message for later
      this.messageQueue.push(message);

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Message timeout - not connected'));
        }, 30000);

        this.responseHandlers.set(message.id, (response) => {
          clearTimeout(timeout);
          resolve(response);
        });
      });
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.responseHandlers.delete(message.id);
        reject(new Error('Message timeout'));
      }, 30000);

      this.responseHandlers.set(message.id, (response) => {
        clearTimeout(timeout);
        resolve(response);
      });

      this.ws!.send(JSON.stringify(message));
    });
  }

  onMessage(callback: (message: ACPMessage) => void): void {
    this.messageListeners.push(callback);
  }

  onResponse(callback: (response: ACPResponse) => void): void {
    this.responseListeners.push(callback);
  }

  // [ACP][FUNCTION][IMPLEMENTATION][ADVANCED][ACP-RECONNECT-01][v2.0][EXPERIMENTAL]

  private async handleReconnection(): Promise<void> {
    // Advanced reconnection logic with exponential backoff
    await this.exponentialBackoffReconnect();
  }

  private async attemptReconnection(serverUrl: string): Promise<void> {
    if (this.isReconnecting || this.reconnectAttempts >= this.maxReconnectAttempts) {
      return;
    }

    this.isReconnecting = true;
    this.reconnectAttempts++;

    const delay = this.calculateReconnectDelay();
    console.log(`[ACP] Attempting reconnection ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect(serverUrl);
      } catch (error) {
        console.error(`[ACP] Reconnection attempt ${this.reconnectAttempts} failed:`, error);
        this.isReconnecting = false;
        this.attemptReconnection(serverUrl);
      }
    }, delay);
  }

  private calculateReconnectDelay(): number {
    // Exponential backoff with jitter
    const exponentialDelay = this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    const jitter = Math.random() * 1000; // Add up to 1 second of jitter
    return Math.min(exponentialDelay + jitter, 30000); // Cap at 30 seconds
  }

  private async exponentialBackoffReconnect(): Promise<void> {
    // This is a more advanced version that could include circuit breaker logic
    // For now, it's similar to the basic reconnection but with more sophisticated backoff
    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(1.5, this.reconnectAttempts),
      60000 // Cap at 1 minute
    );

    await new Promise(resolve => setTimeout(resolve, delay));
  }

  private async registerAgent(): Promise<void> {
    const registerMessage = ACPMessageFactory.createAgentRegister(this.agent);
    await this.sendMessage(registerMessage);
    this.agent.status = 'online';

    // Start heartbeat
    this.startHeartbeat();
  }

  private startHeartbeat(): void {
    setInterval(async () => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        try {
          const heartbeat = ACPMessageFactory.createHeartbeat(this.agent.id);
          await this.sendMessage(heartbeat);
        } catch (error) {
          console.error('[ACP] Heartbeat failed:', error);
        }
      }
    }, 25000); // Send heartbeat every 25 seconds
  }

  private processQueue(): void {
    while (this.messageQueue.length > 0 && this.ws?.readyState === WebSocket.OPEN) {
      const message = this.messageQueue.shift();
      if (message) {
        this.ws.send(JSON.stringify(message));
      }
    }
  }

  private handleResponse(response: ACPResponse): void {
    const handler = this.responseHandlers.get(response.originalMessageId);
    if (handler) {
      handler(response);
      this.responseHandlers.delete(response.originalMessageId);
    }

    // Notify all response listeners
    this.responseListeners.forEach(callback => callback(response));
  }

  private handleMessage(message: ACPMessage): void {
    // Handle special messages
    if (message.type === 'HEARTBEAT') {
      // Respond to heartbeat
      this.sendMessage(ACPMessageFactory.createHeartbeat(this.agent.id));
      return;
    }

    // Notify all message listeners
    this.messageListeners.forEach(callback => callback(message));
  }
}
