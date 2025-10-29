# ACP (Agent Connection Protocol) v2.0

The Agent Connection Protocol (ACP) is a WebSocket-based communication framework for connecting and coordinating multiple AI agents in a distributed system.

## Features

- 🚀 **WebSocket-based**: Real-time bidirectional communication
- 🤖 **Agent Management**: Register, discover, and manage agents with capabilities
- 📨 **Message Protocol**: Structured messaging with validation
- 🔄 **Auto-Reconnection**: Robust client reconnection with exponential backoff
- 💓 **Heartbeat Monitoring**: Automatic agent health monitoring
- 📊 **Task Routing**: Intelligent task delegation based on agent capabilities
- 🧪 **Comprehensive Testing**: Unit tests, integration tests, and stress tests
- 📚 **Rich Examples**: Complete usage demonstrations

## Architecture

### Core Components

1. **ACPServer**: WebSocket server that manages agent connections and routes messages
2. **ACPClient**: WebSocket client for agents to connect and communicate
3. **ACPMessage**: Structured message protocol with validation
4. **MessageFactory**: Factory for creating standard message types

### Message Types

- `TASK_REQUEST`: Request task execution from capable agents
- `TASK_RESPONSE`: Response to task execution
- `AGENT_REGISTER`: Register a new agent with the server
- `AGENT_UPDATE`: Update agent status/capabilities
- `HEARTBEAT`: Health check ping
- `BROADCAST`: Send message to all connected agents
- `AGENT_DISCOVERY`: Discover available agents

## Quick Start

### 1. Start the ACP Server

```bash
bun run acp:server
```

### 2. Create and Connect Agents

```typescript
import { ACPClient, ACPMessageFactory } from './src/acp';

const agent = {
  id: 'my-agent',
  name: 'My Agent',
  capabilities: ['compute', 'data'],
  status: 'offline',
  lastSeen: Date.now()
};

const client = new ACPClient(agent);
await client.connect('ws://localhost:8080/acp');

// Register for task requests
client.onMessage(async (message) => {
  if (message.type === 'TASK_REQUEST') {
    // Process task
    const result = await processTask(message.payload);

    // Send response
    const response = ACPMessageFactory.createTaskResponse(
      agent.id,
      message.id,
      result
    );
    await client.sendMessage(response);
  }
});
```

### 3. Send Tasks

```typescript
// Send a task request
const taskMessage = ACPMessageFactory.createTaskRequest('coordinator', {
  task: 'analyze_data',
  data: myData,
  capabilities: ['data', 'compute']
});

const response = await client.sendMessage(taskMessage);
console.log('Task result:', response.payload);
```

## API Reference

### ACPServer

```typescript
class EnhancedACPServer {
  constructor(port?: number);
  start(): Promise<void>;
  stop(): Promise<void>;
  registerAgent(agent: Agent): void;
  handleMessage(message: ACPMessage): Promise<ACPResponse>;
  broadcast(message: ACPMessage): Promise<void>;
  getAgents(): Agent[];
}
```

### ACPClient

```typescript
class ACPClient {
  constructor(agent: Agent);
  connect(serverUrl: string): Promise<void>;
  disconnect(): Promise<void>;
  sendMessage(message: ACPMessage): Promise<ACPResponse>;
  onMessage(callback: (message: ACPMessage) => void): void;
  onResponse(callback: (response: ACPResponse) => void): void;
}
```

### ACPMessageFactory

```typescript
class ACPMessageFactory {
  static createTaskRequest(sender: string, task: any, targetAgent?: string): StandardACPMessage;
  static createTaskResponse(sender: string, originalMessageId: string, result: any): StandardACPMessage;
  static createAgentRegister(agent: any): StandardACPMessage;
  static createHeartbeat(sender: string): StandardACPMessage;
  static createAgentDiscovery(sender: string): StandardACPMessage;
  static createBroadcast(sender: string, payload: any): StandardACPMessage;
}
```

## Testing

### Run Unit Tests

```bash
bun run acp:test
```

### Run Stress Tests

```bash
bun run acp:stress
```

### Run Demo

```bash
bun run acp:demo
```

## Development

### Code Search

Use the enhanced grep tool to search for ACP components:

```bash
./bin/grep-ai acp           # All ACP components
./bin/grep-ai "acp server"  # ACP server implementations
./bin/grep-ai "acp core"    # Core ACP components
```

### Header Generation

Generate ACP headers for new components:

```bash
bun run headers:acp
```

## Advanced Features

### Agent Capabilities

Agents declare their capabilities on registration:

```typescript
const agent = {
  id: 'specialized-agent',
  name: 'Specialized Agent',
  capabilities: ['machine-learning', 'gpu-compute', 'data-analysis'],
  status: 'offline',
  lastSeen: Date.now()
};
```

### Task Routing

Tasks are automatically routed to agents with matching capabilities:

```typescript
const task = {
  task: 'train_model',
  data: trainingData,
  capabilities: ['machine-learning', 'gpu-compute'] // Required capabilities
};
```

### Broadcast Messaging

Send messages to all connected agents:

```typescript
const broadcast = ACPMessageFactory.createBroadcast('admin', {
  type: 'announcement',
  message: 'System maintenance in 5 minutes',
  priority: 'high'
});
```

### Heartbeat Monitoring

Agents automatically send heartbeats. The server monitors agent health and marks offline agents.

## Performance

- **Concurrent Connections**: Tested with 1000+ simultaneous connections
- **Message Throughput**: Handles high-volume message passing
- **Memory Efficient**: Minimal memory footprint per connection
- **Scalable**: Horizontal scaling support through multiple server instances

## Security

- Message validation and type checking
- Agent authentication (extensible)
- Connection encryption (WebSocket over WSS)
- Rate limiting capabilities

## Integration

ACP integrates seamlessly with the existing betting platform:

- Uses the same TypeScript codebase
- Follows established patterns and conventions
- Compatible with existing testing frameworks
- Header-based code organization

## Examples

See `examples/acp-demo.ts` for comprehensive usage examples including:

- Basic agent connection and communication
- Multi-agent collaboration workflows
- Task delegation and routing
- Broadcast messaging
- Error handling and reconnection

## Contributing

1. Follow the header format: `[ACP][COMPONENT][IMPLEMENTATION][CORE][ACP-NAME-01][v2.0][ACTIVE]`
2. Add comprehensive tests for new features
3. Update documentation and examples
4. Run the full test suite before submitting

## License

MIT License - see project root for details.
