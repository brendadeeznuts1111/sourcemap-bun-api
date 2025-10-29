// [SCRIPT][COMPONENT][IMPLEMENTATION][CORE][GEN-ACP-02][v2.0][ACTIVE]

import { readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const DOMAIN = {
  SETUP: "SETUP", CODE: "CODE", DEPLOY: "DEPLOY",
  AGENT: "AGENT", MCP: "MCP", TELEGRAM: "TELEGRAM",
  POOL: "POOL", ACP: "ACP", TEST: "TEST", SCRIPT: "SCRIPT"
};

let counter = {
  SETUP: 1, CODE: 1, AGENT: 1, MCP: 1,
  TELEGRAM: 1, POOL: 1, ACP: 1, TEST: 1, SCRIPT: 1
};

const SCOPE = {
  COMPONENT: "COMPONENT", FUNCTION: "FUNCTION",
  GLOBAL: "GLOBAL", ENHANCEMENT: "ENHANCEMENT"
};

const TYPE = {
  IMPLEMENTATION: "IMPLEMENTATION", INTERFACE: "INTERFACE",
  TEST: "TEST", DEMO: "DEMO", CODE: "CODE"
};

const META = {
  CORE: "CORE", ADVANCED: "ADVANCED", REQUIRED: "REQUIRED"
};

const VERSION = "v2.0";
const STATUS = {
  ACTIVE: "ACTIVE", STABLE: "STABLE", EXPERIMENTAL: "EXPERIMENTAL",
  DEPRECATED: "DEPRECATED"
};

// [SCRIPT][FUNCTION][IMPLEMENTATION][CORE][GEN-ACP-FUNC-01][v2.0][ACTIVE]

function generateHeader(domain: keyof typeof DOMAIN, scope: keyof typeof SCOPE, type: keyof typeof TYPE, meta: keyof typeof META, idBase: string) {
  const id = `${domain}-${scope}-${type}-${meta}-${idBase}-${counter[domain].toString().padStart(2, '0')}`;
  counter[domain]++;

  return `[${DOMAIN[domain]}][${SCOPE[scope]}][${TYPE[type]}][${META[meta]}][${id}][${VERSION}][${STATUS.ACTIVE}]`;
}

// Auto-generate ACP headers in ACP-related files

// [SCRIPT][FUNCTION][EXECUTION][CORE][GEN-ACP-RUN-01][v2.0][ACTIVE]

function generateACPHeaders() {
  const acpFiles = readdirSync("src").filter(file =>
    file.includes("acp") || file.includes("ACP")
  );

  for (const file of acpFiles) {
    const filePath = join("src", file);
    let content = readFileSync(filePath, "utf-8");

    // Add ACP headers to classes
    content = content.replace(
      /export class (\w*ACP\w*)/g,
      `${generateHeader("ACP", "COMPONENT", "IMPLEMENTATION", "CORE", "ACP-CLASS")}\nexport class $1`
    );

    // Add ACP headers to interfaces
    content = content.replace(
      /export interface (\w*ACP\w*)/g,
      `${generateHeader("ACP", "COMPONENT", "INTERFACE", "CORE", "ACP-IFACE")}\nexport interface $1`
    );

    // Add ACP headers to functions
    content = content.replace(
      /(async|function) (\w*ACP\w*)\s*\(/g,
      `${generateHeader("ACP", "FUNCTION", "IMPLEMENTATION", "CORE", "ACP-FUNC")}\n$1 $2(`
    );

    writeFileSync(filePath, content);
  }
}

// [SCRIPT][FUNCTION][IMPLEMENTATION][CORE][GEN-HEADERS-RUN-01][v2.0][ACTIVE]

function generateAllHeaders() {
  console.log("🔧 Generating headers for all components...");

  // Generate ACP headers
  generateACPHeaders();

  // Generate headers for other domains
  const allFiles = readdirSync("src", { recursive: true })
    .filter((file: any) => typeof file === 'string' && file.endsWith('.ts'))
    .map((file: any) => join("src", file));

  for (const file of allFiles) {
    let content = readFileSync(file, "utf-8");

    // Add headers to classes that don't have them
    if (!content.includes("[ACP]") && !content.includes("[SETUP]")) {
      // Add generic headers for non-ACP components
      content = content.replace(
        /export class (\w+)/g,
        `${generateHeader("CODE", "COMPONENT", "IMPLEMENTATION", "CORE", "CLASS")}\nexport class $1`
      );
    }

    writeFileSync(file, content);
  }

  console.log("✅ Header generation completed!");
}

// Command line interface
const command = process.argv[2];

switch (command) {
  case "acp":
    generateACPHeaders();
    console.log("✅ ACP headers generated!");
    break;

  case "all":
    generateAllHeaders();
    break;

  default:
    console.log("Usage:");
    console.log("  bun run scripts/generate-headers.ts acp    # Generate ACP headers only");
    console.log("  bun run scripts/generate-headers.ts all    # Generate all headers");
    break;
}
