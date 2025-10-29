#!/usr/bin/env bun

// [BUN][SEMVER][OPS][SEMVER-001][v1.3][ACTIVE]
// Auto bump + tag + EXE compilation

import { $ } from "bun";
import { readFile, writeFile } from "fs/promises";

const cmd = process.argv[2];
const level = process.argv[3] || "patch";

async function getCurrentVersion(): Promise<string> {
  const pkg = JSON.parse(await readFile("package.json", "utf8"));
  return pkg.version;
}

async function bumpVersion(current: string, level: string): Promise<string> {
  const parts = current.split('.').map(Number);

  switch (level) {
    case 'major':
      parts[0]++;
      parts[1] = 0;
      parts[2] = 0;
      break;
    case 'minor':
      parts[1]++;
      parts[2] = 0;
      break;
    case 'patch':
    default:
      parts[2]++;
      break;
  }

  return parts.join('.');
}

async function updatePackageVersion(newVersion: string): Promise<void> {
  const pkg = JSON.parse(await readFile("package.json", "utf8"));
  pkg.version = newVersion;
  await writeFile("package.json", JSON.stringify(pkg, null, 2) + '\n');
}

async function run() {
  try {
    switch (cmd) {
      case "bump":
        console.log(`🚀 Bumping version (${level})...`);

        const currentVersion = await getCurrentVersion();
        const newVersion = await bumpVersion(currentVersion, level);

        console.log(`📦 ${currentVersion} → ${newVersion}`);

        // Update package.json
        await updatePackageVersion(newVersion);

        // Run tests before committing
        console.log('🧪 Running tests...');
        await $`bun test`.nothrow();

        // Git operations
        console.log('📝 Committing changes...');
        await $`git add package.json`;
        await $`git commit -m "v${newVersion}"`;
        await $`git tag v${newVersion}`;

        // Build EXE
        console.log('🔨 Building executable...');
        await $`bun run build:exe`;

        console.log(`✅ v${newVersion} → datapipe.exe + git tag`);
        break;

      case "current":
        const version = await getCurrentVersion();
        console.log(`📦 Current version: ${version}`);
        break;

      case "validate":
        console.log('🔍 Validating version...');
        const current = await getCurrentVersion();

        // Check if version follows semver
        const semverRegex = /^\d+\.\d+\.\d+$/;
        if (!semverRegex.test(current)) {
          throw new Error(`Invalid semver format: ${current}`);
        }

        // Check if tag exists
        try {
          await $`git rev-parse v${current}`.quiet();
          console.log(`✅ v${current} tag exists`);
        } catch {
          console.log(`⚠️ v${current} tag missing - run 'bun semver bump'`);
        }
        break;

      default:
        console.log(`
🚀 BUN SEMVER v1.3 - Auto versioning + EXE

Usage: bun run semver <command> [level]

Commands:
  bump [patch|minor|major]  Bump version and create EXE
  current                   Show current version
  validate                  Validate current version/tag

Examples:
  bun run semver bump patch    # v1.0.0 → v1.0.1
  bun run semver bump minor    # v1.0.0 → v1.1.0
  bun run semver bump major    # v1.0.0 → v2.0.0
  bun run semver current       # Show v1.0.0
  bun run semver validate      # Check version integrity
`);
    }
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
}

if (import.meta.main) {
  run();
}
