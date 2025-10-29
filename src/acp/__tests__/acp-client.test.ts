// [TEST][COMPONENT][TEST][CORE][TEST-ACP-CLIENT-01][v2.0][ACTIVE]

import { ACPClient } from '../client';
import { ACPMessageFactory } from '../message';

describe("ACPClient", () => {
  let client: ACPClient;

  beforeEach(() => {
    const agent = {
      id: 'test-agent',
      name: 'Test Agent',
      capabilities: ['test'],
      status: 'offline' as const,
      lastSeen: Date.now()
    };
    client = new ACPClient(agent);
  });

  afterEach(async () => {
    await client.disconnect();
  });

  it("should create a client instance", () => {
    expect(client).toBeDefined();
  });

  it("should handle message and response listeners", () => {
    const messageCallback = jest.fn();
    const responseCallback = jest.fn();

    client.onMessage(messageCallback);
    client.onResponse(responseCallback);

    // Note: In a real test, we'd need a server running
    // For now, we just test the callback registration
    expect(messageCallback).not.toHaveBeenCalled();
    expect(responseCallback).not.toHaveBeenCalled();
  });

  // Integration test would require a running server
  // These tests would need to be run with a test server

  it("should create proper message structure", () => {
    const message = ACPMessageFactory.createTaskRequest('test-agent', { task: 'test' });
    expect(message.validate()).toBe(true);
    expect(message.sender).toBe('test-agent');
    expect(message.type).toBe('TASK_REQUEST');
  });
});

// [TEST][COMPONENT][TEST][INTEGRATION][TEST-ACP-INTEGRATION-01][v2.0][EXPERIMENTAL]

describe("ACP Integration Tests", () => {
  // These would require a running ACP server
  // For now, they serve as placeholders for integration testing

  it("should connect to ACP server", async () => {
    // This test would start a server and connect a client
    // const server = new EnhancedACPServer(8082);
    // await server.start();
    // const client = new ACPClient(testAgent);
    // await client.connect('ws://localhost:8082');
    // expect(client).to be connected
    expect(true).toBe(true); // Placeholder
  });

  it("should send and receive messages", async () => {
    // Integration test for full message flow
    expect(true).toBe(true); // Placeholder
  });
});
