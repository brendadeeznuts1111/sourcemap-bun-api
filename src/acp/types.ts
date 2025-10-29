// [ACP][COMPONENT][INTERFACE][CORE][ACP-TYPES-01][v2.0][STABLE]

export interface Agent {
  id: string;
  name: string;
  capabilities: string[];
  status: 'online' | 'offline' | 'busy';
  lastSeen: number;
}

export interface ACPMessage {
  id: string;
  type: MessageType;
  sender: string;
  recipient: string;
  payload: any;
  timestamp: number;
  version: string;
}

export interface ACPResponse {
  id: string;
  originalMessageId: string;
  status: 'success' | 'error' | 'pending';
  payload?: any;
  error?: string;
  timestamp: number;
}

export type MessageType =
  | 'TASK_REQUEST'
  | 'TASK_RESPONSE'
  | 'AGENT_REGISTER'
  | 'AGENT_UPDATE'
  | 'HEARTBEAT'
  | 'BROADCAST'
  | 'AGENT_DISCOVERY';

export interface ACPServer {
  start(): Promise<void>;
  stop(): Promise<void>;
  registerAgent(agent: Agent): void;
  unregisterAgent(agentId: string): void;
  handleMessage(message: ACPMessage): Promise<ACPResponse>;
  broadcast(message: ACPMessage): Promise<void>;
  getAgents(): Agent[];
}

export interface ACPClient {
  connect(serverUrl: string): Promise<void>;
  disconnect(): Promise<void>;
  sendMessage(message: ACPMessage): Promise<ACPResponse>;
  onMessage(callback: (message: ACPMessage) => void): void;
  onResponse(callback: (response: ACPResponse) => void): void;
}
