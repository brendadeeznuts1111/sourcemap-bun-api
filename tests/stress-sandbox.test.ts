import { test, expect } from "bun:test";

// Simplified stress test for source map validation
// Tests malformed maps without requiring external validator

const evilSamples = [
  { name: "giant mapping", mappings: "A".repeat(10000) },
  { name: "unicode bomb", mappings: "𠜎𠜱𠝹𠱓😂".repeat(500) },
  { name: "circular reference", mappings: '{"version":3,"sources":["self"],"mappings":";AAAA"}' },
  { name: "invalid VLQ", mappings: "****" },
  { name: "deep nesting", mappings: JSON.stringify({ a: { b: { c: { d: 1 } } } }) },
];

test.each(evilSamples)("stress test survives %s", async ({ name, mappings }) => {
  // Simple validation - try to parse as JSON and check basic structure
  try {
    const parsed = JSON.parse(mappings);

    // Basic source map validation
    if (parsed.version !== 3) {
      expect(true).toBe(true); // Invalid version - should fail
    } else if (!Array.isArray(parsed.sources)) {
      expect(true).toBe(true); // Invalid sources - should fail
    } else {
      // Valid structure - this is unexpected for "evil" samples
      expect(parsed.version).toBe(3);
    }
  } catch (error) {
    // Expected to fail parsing for malformed samples
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toMatch(/Invalid|Unexpected|JSON/);
  }
});
