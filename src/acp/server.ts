// [ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-SERVER-01][v2.0][ACTIVE]

import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { ACPServer, Agent, ACPMessage, ACPResponse, MessageType } from './types';

// [ACP][COMPONENT][INTERFACE][CORE][ACP-IFACE-01][v2.0][STABLE]

interface ACPServer {
  start(): Promise<void>;
  registerAgent(agent: Agent): void;
  handleMessage(message: ACPMessage): Promise<ACPResponse>;
  broadcast(message: ACPMessage): Promise<void>;
}

// [ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-IMPL-01][v2.0][ACTIVE]

export class EnhancedACPServer implements ACPServer {
  private agents: Map<string, Agent> = new Map();
  private connections: Map<string, WebSocket> = new Map();
  private wss?: WebSocketServer;
  private heartbeatInterval?: NodeJS.Timeout;
  private readonly HEARTBEAT_INTERVAL = 30000; // 30 seconds

  constructor(private port: number = 8080) {}

  async start(): Promise<void> {
    this.wss = new WebSocketServer({ port: this.port });

    this.wss.on('connection', (ws: WebSocket, request: IncomingMessage) => {
      this.handleConnection(ws, request);
    });

    this.startHeartbeat();
    console.log(`[ACP] Server started on port ${this.port}`);
  }

  async stop(): Promise<void> {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    if (this.wss) {
      this.wss.close();
    }

    // Close all connections
    for (const [agentId, ws] of this.connections) {
      ws.close();
    }

    this.connections.clear();
    this.agents.clear();
  }

  // [ACP][FUNCTION][IMPLEMENTATION][CORE][ACP-REGISTER-01][v2.0][ACTIVE]

  registerAgent(agent: Agent): void {
    this.agents.set(agent.id, { ...agent, status: 'online', lastSeen: Date.now() });
    this.broadcastAgentUpdate(agent);
  }

  unregisterAgent(agentId: string): void {
    this.agents.delete(agentId);
    const ws = this.connections.get(agentId);
    if (ws) {
      ws.close();
      this.connections.delete(agentId);
    }
  }

  getAgents(): Agent[] {
    return Array.from(this.agents.values());
  }

  // [ACP][FUNCTION][IMPLEMENTATION][ADVANCED][ACP-BROADCAST-01][v2.0][EXPERIMENTAL]

  async broadcast(message: ACPMessage): Promise<void> {
    const promises = Array.from(this.connections.values()).map(conn =>
      this.sendToConnection(conn, message)
    );
    await Promise.all(promises);
  }

  async handleMessage(message: ACPMessage): Promise<ACPResponse> {
    try {
      switch (message.type) {
        case 'AGENT_REGISTER':
          const agent: Agent = message.payload;
          this.registerAgent(agent);
          return {
            id: this.generateId(),
            originalMessageId: message.id,
            status: 'success',
            timestamp: Date.now()
          };

        case 'TASK_REQUEST':
          return await this.handleTaskRequest(message);

        case 'HEARTBEAT':
          return this.handleHeartbeat(message);

        case 'AGENT_DISCOVERY':
          return {
            id: this.generateId(),
            originalMessageId: message.id,
            status: 'success',
            payload: this.getAgents(),
            timestamp: Date.now()
          };

        default:
          return {
            id: this.generateId(),
            originalMessageId: message.id,
            status: 'error',
            error: `Unknown message type: ${message.type}`,
            timestamp: Date.now()
          };
      }
    } catch (error) {
      return {
        id: this.generateId(),
        originalMessageId: message.id,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  private handleConnection(ws: WebSocket, request: IncomingMessage): void {
    const agentId = this.generateId();
    this.connections.set(agentId, ws);

    ws.on('message', async (data: Buffer) => {
      try {
        const message: ACPMessage = JSON.parse(data.toString());
        const response = await this.handleMessage(message);
        ws.send(JSON.stringify(response));
      } catch (error) {
        const errorResponse: ACPResponse = {
          id: this.generateId(),
          originalMessageId: 'unknown',
          status: 'error',
          error: 'Invalid message format',
          timestamp: Date.now()
        };
        ws.send(JSON.stringify(errorResponse));
      }
    });

    ws.on('close', () => {
      this.connections.delete(agentId);
      // Mark agent as offline
      const agent = this.agents.get(agentId);
      if (agent) {
        agent.status = 'offline';
        agent.lastSeen = Date.now();
      }
    });

    ws.on('error', (error) => {
      console.error(`[ACP] Connection error for agent ${agentId}:`, error);
    });
  }

  private async handleTaskRequest(message: ACPMessage): Promise<ACPResponse> {
    // Route task to appropriate agent based on capabilities
    const targetAgents = this.findAgentsForTask(message.payload);

    if (targetAgents.length === 0) {
      return {
        id: this.generateId(),
        originalMessageId: message.id,
        status: 'error',
        error: 'No agents available for this task',
        timestamp: Date.now()
      };
    }

    // For now, send to first available agent
    const targetAgent = targetAgents[0];
    const ws = this.connections.get(targetAgent.id);

    if (!ws) {
      return {
        id: this.generateId(),
        originalMessageId: message.id,
        status: 'error',
        error: 'Target agent not connected',
        timestamp: Date.now()
      };
    }

    await this.sendToConnection(ws, message);

    return {
      id: this.generateId(),
      originalMessageId: message.id,
      status: 'pending',
      timestamp: Date.now()
    };
  }

  private handleHeartbeat(message: ACPMessage): ACPResponse {
    const agent = this.agents.get(message.sender);
    if (agent) {
      agent.lastSeen = Date.now();
      agent.status = 'online';
    }

    return {
      id: this.generateId(),
      originalMessageId: message.id,
      status: 'success',
      timestamp: Date.now()
    };
  }

  private findAgentsForTask(task: any): Agent[] {
    const requiredCapabilities = task.capabilities || [];
    return Array.from(this.agents.values()).filter(agent =>
      agent.status === 'online' &&
      requiredCapabilities.every((cap: string) => agent.capabilities.includes(cap))
    );
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      const timeoutThreshold = now - (this.HEARTBEAT_INTERVAL * 2);

      // Check for timed out agents
      for (const [agentId, agent] of this.agents) {
        if (agent.lastSeen < timeoutThreshold) {
          agent.status = 'offline';
        }
      }

      // Send heartbeat to all connections
      const heartbeatMessage: ACPMessage = {
        id: this.generateId(),
        type: 'HEARTBEAT',
        sender: 'server',
        recipient: 'broadcast',
        payload: { timestamp: now },
        timestamp: now,
        version: 'v2.0'
      };

      this.broadcast(heartbeatMessage);
    }, this.HEARTBEAT_INTERVAL);
  }

  private broadcastAgentUpdate(agent: Agent): void {
    const updateMessage: ACPMessage = {
      id: this.generateId(),
      type: 'AGENT_UPDATE',
      sender: 'server',
      recipient: 'broadcast',
      payload: agent,
      timestamp: Date.now(),
      version: 'v2.0'
    };

    this.broadcast(updateMessage);
  }

  private async sendToConnection(ws: WebSocket, message: ACPMessage): Promise<void> {
    return new Promise((resolve, reject) => {
      ws.send(JSON.stringify(message), (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  private generateId(): string {
    return `acp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
