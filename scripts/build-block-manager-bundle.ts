#!/usr/bin/env tsx

import { execSync } from 'child_process';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';

/**
 * Build script for block manager ESM bundle
 * Converts legacy AMD code to modern ESM bundle
 */

async function buildBlockManagerBundle() {
  console.log('🔨 Building Block Manager ESM Bundle...\n');

  const distDir = join(process.cwd(), 'dist');
  const bundlePath = join(distDir, 'block-manager-bundle.js');

  try {
    // Ensure dist directory exists
    if (!existsSync(distDir)) {
      mkdirSync(distDir, { recursive: true });
      console.log('📁 Created dist directory');
    }

    // Build command (similar to user's example)
    const buildCommand = [
      'bun build src/bun/block-manager-bundle.js',
      '--outdir=dist',
      '--target=browser',
      '--format=iife',
      '--global-name=blockManagerBundle',
      '--external=globalThis',
      '--minify' // Add minification for production
    ].join(' ');

    console.log('⚙️  Running build command:');
    console.log(buildCommand);
    console.log();

    // Execute build
    execSync(buildCommand, {
      stdio: 'inherit',
      cwd: process.cwd()
    });

    // Verify build output
    if (existsSync(bundlePath)) {
      const stats = execSync(`ls -lh ${bundlePath}`).toString().trim();
      console.log('✅ Build successful!');
      console.log(`📦 Output: ${stats}`);
      console.log(`🎯 Bundle ready at: ${bundlePath}`);

      // Check bundle content (basic validation)
      const bundleContent = execSync(`head -20 ${bundlePath}`).toString();
      console.log('\n📋 Bundle preview:');
      console.log(bundleContent.split('\n').slice(0, 5).join('\n'));
      console.log('...');

    } else {
      throw new Error('Bundle file not found after build');
    }

  } catch (error: any) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
  }
}

// Check if block manager source exists
function checkSourceExists() {
  const sourcePath = join(process.cwd(), 'src/bun/block-manager-bundle.js');

  if (!existsSync(sourcePath)) {
    console.log('⚠️  Source file not found:', sourcePath);
    console.log('📝 Creating template source file...\n');

    // Create template source file using Bun.file
    const templateContent = `/**
 * Block Manager Bundle - ESM Migration
 * This file contains the migrated block manager code from AMD to ESM
 */

// Legacy global functions (maintained for compatibility)
globalThis.blockManager = {
  init() {
    console.log('Block Manager initialized (ESM version)');
    // Initialize block manager logic here
  },

  loadAgentSelector() {
    console.log('Agent Selector loaded (ESM version)');
    // Agent selector logic here
  },

  // Export legacy AMD modules as named exports
  blockManager: {
    init: () => globalThis.blockManager.init()
  },

  agentSelector: {
    load: () => globalThis.blockManager.loadAgentSelector()
  }
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    globalThis.blockManager.init();
  });
} else {
  globalThis.blockManager.init();
}

export default globalThis.blockManager;
`;

    try {
      // Ensure directory exists
      execSync('mkdir -p src/bun');

      // Write file using Bun
      Bun.write(sourcePath, templateContent);

      console.log('✅ Created template source file');
      console.log('🔧 Please replace with your actual block manager code\n');
    } catch (error) {
      console.error('❌ Failed to create template file:', error);
      throw error;
    }
  }
}

// Run build
async function main() {
  console.log('🚀 Block Manager Bundle Builder\n');

  checkSourceExists();
  await buildBlockManagerBundle();

  console.log('\n🎉 Block Manager bundle build complete!');
  console.log('💡 Ready to serve with HTML rewriter middleware');
}

main().catch(console.error);
