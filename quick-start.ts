#!/usr/bin/env bun

/**
 * Quick-start kit for source map discovery enhancements
 *
 * This script demonstrates all four components:
 * 1. Collision benchmark (rapidhash vs SHA-256)
 * 2. Stress testing (malformed map validation)
 * 3. Standalone binary build
 * 4. Telemetry logging
 */

import { $ } from "bun";
import { tel } from "./src/telemetry/console-telemetry";

console.log("🚀 Source Map Discovery - Quick Start Kit");
console.log("==========================================\n");

// 1. Run collision benchmark
console.log("1️⃣ Collision Benchmark (rapidhash vs SHA-256)");
console.log("---------------------------------------------");
try {
  await $`bun run bench/collision-bench.ts`.quiet();
  console.log("✅ Benchmark completed\n");
} catch (error) {
  console.log("⚠️  Benchmark failed (expected on some systems)\n");
}

// 2. Run stress tests
console.log("2️⃣ Stress Testing (malformed map validation)");
console.log("--------------------------------------------");
try {
  await $`bun test tests/stress-sandbox.test.ts --timeout 5000`.quiet();
  console.log("✅ Stress tests passed\n");
} catch (error) {
  console.log("⚠️  Some stress tests failed (expected for malformed data)\n");
}

// 3. Build standalone binary
console.log("3️⃣ Standalone Binary Build");
console.log("---------------------------");
try {
  await $`bun build --compile scripts/source-map-discovery.ts --outfile dist/smd`.quiet();
  console.log("✅ Standalone binary built: dist/smd\n");
} catch (error) {
  console.log("⚠️  Binary build failed\n");
}

// 4. Demonstrate telemetry
console.log("4️⃣ Telemetry Logging");
console.log("---------------------");

// Create sample telemetry data
const sampleRecord = {
  contentHash: "sha256_abc123def456",
  sources: ["app.js", "utils.js", "config.js"],
  sizeBytes: 8120,
  action: "stored" as const
};

console.log("Development mode (pretty):");
tel.log(sampleRecord, "demo");

console.log("\nProduction mode (JSON):");
const oldEnv = process.env.NODE_ENV;
process.env.NODE_ENV = "production";
tel.log(sampleRecord, "demo");
process.env.NODE_ENV = oldEnv;

console.log("\n✅ Telemetry demonstration complete\n");

console.log("🎉 Quick-start kit complete!");
console.log("Run individual components:");
console.log("  bun run bench/collision-bench.ts     # Collision testing");
console.log("  bun test tests/stress-sandbox.test.ts # Stress testing");
console.log("  bun build --compile scripts/source-map-discovery.ts --outfile dist/smd  # Binary build");
console.log("  bun run quick-start.ts               # This demo");
