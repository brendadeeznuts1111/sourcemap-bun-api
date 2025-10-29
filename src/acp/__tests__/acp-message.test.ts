// [TEST][COMPONENT][TEST][CORE][TEST-ACP-MESSAGE-01][v2.0][ACTIVE]

import { StandardACPMessage, ACPMessageFactory } from '../message';

describe("StandardACPMessage", () => {
  it("should create a valid message", () => {
    const message = new StandardACPMessage('TASK_REQUEST', 'sender', { task: 'test' });

    expect(message.id).toBeDefined();
    expect(message.type).toBe('TASK_REQUEST');
    expect(message.sender).toBe('sender');
    expect(message.recipient).toBe('broadcast');
    expect(message.payload).toEqual({ task: 'test' });
    expect(message.timestamp).toBeDefined();
    expect(message.version).toBe('v2.0');
  });

  it("should validate correctly", () => {
    const validMessage = new StandardACPMessage('TASK_REQUEST', 'sender', {});
    expect(validMessage.validate()).toBe(true);

    const invalidMessage = new StandardACPMessage('TASK_REQUEST', '', {});
    invalidMessage.id = ''; // Make it invalid
    expect(invalidMessage.validate()).toBe(false);
  });

  it("should serialize and deserialize correctly", () => {
    const original = new StandardACPMessage('TASK_REQUEST', 'sender', { data: 'test' });
    const json = original.toJSON();
    const deserialized = StandardACPMessage.fromJSON(json);

    expect(deserialized).toBeTruthy();
    expect(deserialized!.id).toBe(original.id);
    expect(deserialized!.type).toBe(original.type);
    expect(deserialized!.sender).toBe(original.sender);
    expect(deserialized!.payload).toEqual(original.payload);
  });

  it("should handle invalid JSON gracefully", () => {
    const result = StandardACPMessage.fromJSON({ invalid: 'data' });
    expect(result).toBeNull();
  });
});

describe("ACPMessageFactory", () => {
  it("should create task request messages", () => {
    const message = ACPMessageFactory.createTaskRequest('sender', { task: 'compute' });
    expect(message.type).toBe('TASK_REQUEST');
    expect(message.sender).toBe('sender');
    expect(message.payload.task).toBe('compute');
  });

  it("should create task response messages", () => {
    const message = ACPMessageFactory.createTaskResponse('sender', 'original-id', { result: 'done' });
    expect(message.type).toBe('TASK_RESPONSE');
    expect(message.sender).toBe('sender');
    expect(message.payload.originalMessageId).toBe('original-id');
    expect(message.payload.result).toBe('done');
  });

  it("should create agent register messages", () => {
    const agent = { id: 'agent-1', name: 'Test Agent', capabilities: [] };
    const message = ACPMessageFactory.createAgentRegister(agent);
    expect(message.type).toBe('AGENT_REGISTER');
    expect(message.sender).toBe('agent-1');
    expect(message.payload).toEqual(agent);
  });

  it("should create heartbeat messages", () => {
    const message = ACPMessageFactory.createHeartbeat('agent-1');
    expect(message.type).toBe('HEARTBEAT');
    expect(message.sender).toBe('agent-1');
    expect(message.payload.timestamp).toBeDefined();
  });

  it("should create agent discovery messages", () => {
    const message = ACPMessageFactory.createAgentDiscovery('client');
    expect(message.type).toBe('AGENT_DISCOVERY');
    expect(message.sender).toBe('client');
  });

  it("should create broadcast messages", () => {
    const message = ACPMessageFactory.createBroadcast('sender', { data: 'test' });
    expect(message.type).toBe('BROADCAST');
    expect(message.sender).toBe('sender');
    expect(message.payload.data).toBe('test');
  });
});
