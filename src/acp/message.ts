// [ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-MESSAGE-01][v2.0][ACTIVE]

import { ACPMessage, MessageType } from './types';

// [ACP][COMPONENT][INTERFACE][CORE][ACP-MSG-IFACE-01][v2.0][STABLE]

interface ACPMessage {
  id: string;
  type: MessageType;
  sender: string;
  recipient: string;
  payload: any;
  timestamp: number;
  version: string;
}

// [ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-MSG-IMPL-01][v2.0][ACTIVE]

export class StandardACPMessage implements ACPMessage {
  id: string;
  type: MessageType;
  sender: string;
  recipient: string;
  payload: any;
  timestamp: number;
  version: string;

  constructor(type: MessageType, sender: string, payload: any, recipient: string = 'broadcast') {
    this.id = this.generateMessageId();
    this.type = type;
    this.sender = sender;
    this.recipient = recipient;
    this.payload = payload;
    this.timestamp = Date.now();
    this.version = 'v2.0';
  }

  // [ACP][FUNCTION][IMPLEMENTATION][CORE][ACP-VALIDATE-01][v2.0][ACTIVE]

  validate(): boolean {
    return !!this.id && !!this.type && !!this.sender && this.timestamp > 0;
  }

  toJSON(): ACPMessage {
    return {
      id: this.id,
      type: this.type,
      sender: this.sender,
      recipient: this.recipient,
      payload: this.payload,
      timestamp: this.timestamp,
      version: this.version
    };
  }

  static fromJSON(data: any): StandardACPMessage | null {
    try {
      if (!data.id || !data.type || !data.sender || !data.timestamp) {
        return null;
      }

      const message = new StandardACPMessage(data.type, data.sender, data.payload, data.recipient);
      message.id = data.id;
      message.timestamp = data.timestamp;
      message.version = data.version || 'v2.0';

      return message;
    } catch (error) {
      return null;
    }
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// [ACP][COMPONENT][IMPLEMENTATION][ADVANCED][ACP-MSG-FACTORY-01][v2.0][EXPERIMENTAL]

export class ACPMessageFactory {
  static createTaskRequest(sender: string, task: any, targetAgent?: string): StandardACPMessage {
    return new StandardACPMessage('TASK_REQUEST', sender, task, targetAgent || 'broadcast');
  }

  static createTaskResponse(sender: string, originalMessageId: string, result: any): StandardACPMessage {
    return new StandardACPMessage('TASK_RESPONSE', sender, {
      originalMessageId,
      result
    });
  }

  static createAgentRegister(agent: any): StandardACPMessage {
    return new StandardACPMessage('AGENT_REGISTER', agent.id, agent);
  }

  static createHeartbeat(sender: string): StandardACPMessage {
    return new StandardACPMessage('HEARTBEAT', sender, { timestamp: Date.now() });
  }

  static createAgentDiscovery(sender: string): StandardACPMessage {
    return new StandardACPMessage('AGENT_DISCOVERY', sender, {});
  }

  static createBroadcast(sender: string, payload: any): StandardACPMessage {
    return new StandardACPMessage('BROADCAST', sender, payload);
  }
}
