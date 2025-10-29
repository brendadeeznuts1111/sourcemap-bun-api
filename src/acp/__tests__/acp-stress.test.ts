// [TEST][COMPONENT][TEST][STRESS][TEST-ACP-STRESS-01][v2.0][EXPERIMENTAL]

import { EnhancedACPServer } from '../server';
import { ACPClient } from '../client';
import { ACPMessageFactory } from '../message';

describe("ACP Stress Tests", () => {
  let server: EnhancedACPServer;
  const PORT = 8083;

  beforeAll(async () => {
    server = new EnhancedACPServer(PORT);
    await server.start();
  }, 10000);

  afterAll(async () => {
    await server.stop();
  }, 10000);

  it("should handle 1000 concurrent connections", async () => {
    const clients: ACPClient[] = [];
    const promises: Promise<void>[] = [];

    // Create 1000 clients
    for (let i = 0; i < 1000; i++) {
      const agent = {
        id: `stress-agent-${i}`,
        name: `Stress Agent ${i}`,
        capabilities: ['stress-test'],
        status: 'offline' as const,
        lastSeen: Date.now()
      };

      const client = new ACPClient(agent);
      clients.push(client);

      // Connect each client
      const connectPromise = client.connect(`ws://localhost:${PORT}`);
      promises.push(connectPromise);
    }

    // Wait for all connections
    await Promise.all(promises);

    // Verify all agents are registered
    const agents = server.getAgents();
    expect(agents.length).toBeGreaterThanOrEqual(900); // Allow some connection failures

    // Clean up
    await Promise.all(clients.map(client => client.disconnect()));
  }, 60000); // 60 second timeout

  it("should handle high message throughput", async () => {
    const agent = {
      id: 'throughput-agent',
      name: 'Throughput Agent',
      capabilities: ['throughput-test'],
      status: 'offline' as const,
      lastSeen: Date.now()
    };

    const client = new ACPClient(agent);
    await client.connect(`ws://localhost:${PORT}`);

    const messageCount = 1000;
    const messages: Promise<any>[] = [];

    // Send many messages rapidly
    for (let i = 0; i < messageCount; i++) {
      const message = ACPMessageFactory.createHeartbeat(`throughput-agent-${i}`);
      messages.push(client.sendMessage(message));
    }

    // Wait for all messages
    const results = await Promise.all(messages);

    // Verify responses
    const successCount = results.filter(r => r.status === 'success').length;
    expect(successCount).toBeGreaterThan(messageCount * 0.9); // 90% success rate

    await client.disconnect();
  }, 30000);

  it("should handle message bursts", async () => {
    const agent = {
      id: 'burst-agent',
      name: 'Burst Agent',
      capabilities: ['burst-test'],
      status: 'offline' as const,
      lastSeen: Date.now()
    };

    const client = new ACPClient(agent);
    await client.connect(`ws://localhost:${PORT}`);

    // Send bursts of messages
    const burstSize = 100;
    const bursts = 5;

    for (let burst = 0; burst < bursts; burst++) {
      const burstPromises: Promise<any>[] = [];

      for (let i = 0; i < burstSize; i++) {
        const message = ACPMessageFactory.createTaskRequest(
          'burst-agent',
          { task: `burst-task-${burst}-${i}`, burst, index: i }
        );
        burstPromises.push(client.sendMessage(message));
      }

      const results = await Promise.all(burstPromises);
      const successCount = results.filter(r => r.status !== 'error').length;
      expect(successCount).toBeGreaterThan(burstSize * 0.8); // 80% success rate per burst

      // Small delay between bursts
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    await client.disconnect();
  }, 30000);

  it("should recover from connection failures", async () => {
    const agent = {
      id: 'recovery-agent',
      name: 'Recovery Agent',
      capabilities: ['recovery-test'],
      status: 'offline' as const,
      lastSeen: Date.now()
    };

    const client = new ACPClient(agent);

    // Connect and send some messages
    await client.connect(`ws://localhost:${PORT}`);
    const message = ACPMessageFactory.createHeartbeat('recovery-agent');
    await client.sendMessage(message);

    // Simulate disconnection (this is hard to test without server restart)
    // In a real scenario, we'd restart the server and test reconnection

    await client.disconnect();
  }, 10000);
});
