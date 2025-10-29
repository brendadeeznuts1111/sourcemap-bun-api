// [TEST][COMPONENT][TEST][CORE][TEST-ACP-SERVER-01][v2.0][ACTIVE]

import { EnhancedACPServer } from '../server';
import { ACPMessageFactory, StandardACPMessage } from '../message';

describe("EnhancedACPServer", () => {
  let server: EnhancedACPServer;

  beforeEach(async () => {
    server = new EnhancedACPServer(8081); // Use different port for tests
  });

  afterEach(async () => {
    await server.stop();
  });

  it("should start and accept connections", async () => {
    await server.start();
    expect(server.getAgents()).toHaveLength(0);
  });

  it("should handle agent registration", async () => {
    await server.start();

    const message = ACPMessageFactory.createAgentRegister({
      id: 'test-agent',
      name: 'Test Agent',
      capabilities: ['test'],
      status: 'online',
      lastSeen: Date.now()
    });

    const response = await server.handleMessage(message);
    expect(response.status).toBe('success');

    const agents = server.getAgents();
    expect(agents).toHaveLength(1);
    expect(agents[0].id).toBe('test-agent');
  });

  it("should handle task requests", async () => {
    await server.start();

    // Register an agent first
    const registerMessage = ACPMessageFactory.createAgentRegister({
      id: 'worker-agent',
      name: 'Worker Agent',
      capabilities: ['compute'],
      status: 'online',
      lastSeen: Date.now()
    });

    await server.handleMessage(registerMessage);

    // Send a task request
    const taskMessage = ACPMessageFactory.createTaskRequest('client', {
      task: 'compute_pi',
      capabilities: ['compute']
    });

    const response = await server.handleMessage(taskMessage);
    expect(response.status).toBe('pending'); // Task should be routed
  });

  it("should handle heartbeat messages", async () => {
    await server.start();

    const heartbeat = ACPMessageFactory.createHeartbeat('test-agent');
    const response = await server.handleMessage(heartbeat);
    expect(response.status).toBe('success');
  });

  it("should handle agent discovery", async () => {
    await server.start();

    const discovery = ACPMessageFactory.createAgentDiscovery('client');
    const response = await server.handleMessage(discovery);
    expect(response.status).toBe('success');
    expect(Array.isArray(response.payload)).toBe(true);
  });

  it("should handle unknown message types", async () => {
    await server.start();

    const unknownMessage = new StandardACPMessage('UNKNOWN_TYPE' as any, 'sender', {});
    const response = await server.handleMessage(unknownMessage);
    expect(response.status).toBe('error');
    expect(response.error).toContain('Unknown message type');
  });

  // [TEST][FUNCTION][TEST][ADVANCED][TEST-ACP-STRESS-01][v2.0][EXPERIMENTAL]

  it("should handle multiple concurrent messages", async () => {
    await server.start();

    const messages = Array.from({ length: 100 }, (_, i) =>
      ACPMessageFactory.createHeartbeat(`agent-${i}`)
    );

    const responses = await Promise.all(
      messages.map(msg => server.handleMessage(msg))
    );

    responses.forEach(response => {
      expect(response.status).toBe('success');
    });
  });
});
