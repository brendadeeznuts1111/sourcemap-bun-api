#!/usr/bin/env bun

/**
 * Build Unified Platform Bundle
 *
 * Compiles the unified platform bundle from TypeScript to ESM JavaScript.
 * This bundle replaces all legacy AMD modules with modern APIs.
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';

async function buildUnifiedBundle() {
  console.log('🚀 Building unified platform bundle...');

  const sourcePath = join(process.cwd(), 'src/bun/unified/bundle.ts');
  const outputDir = join(process.cwd(), 'dist');
  const outputPath = join(outputDir, 'bundle.js');

  try {
    // Ensure output directory exists
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }

    // Check if source file exists
    if (!existsSync(sourcePath)) {
      throw new Error(`Source file not found: ${sourcePath}`);
    }

    // Build the bundle using Bun's bundler
    console.log('📦 Bundling TypeScript to ESM...');

    const buildResult = await Bun.build({
      entrypoints: [sourcePath],
      outdir: outputDir,
      target: 'browser',
      format: 'esm',
      minify: false, // Keep readable for debugging during migration
      sourcemap: 'external',
      define: {
        // Define environment variables
        'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
        'process.env.API_BASE_URL': JSON.stringify(process.env.API_BASE_URL || '/api/v1'),
        'process.env.WS_URL': JSON.stringify(process.env.WS_URL || 'wss://localhost:3000/ws')
      }
    });

    if (!buildResult.success) {
      console.error('❌ Build failed:', buildResult.logs);
      process.exit(1);
    }

    console.log('✅ Bundle built successfully');
    console.log(`📁 Output: ${outputPath}`);

    // Verify the bundle was created
    if (!existsSync(outputPath)) {
      throw new Error(`Output file was not created: ${outputPath}`);
    }

    // Read and validate the bundle
    const bundleContent = await Bun.file(outputPath).text();
    console.log(`📊 Bundle size: ${(bundleContent.length / 1024).toFixed(2)} KB`);

    // Basic validation - check for key exports
    if (!bundleContent.includes('unifiedPlatform')) {
      console.warn('⚠️  Warning: unifiedPlatform not found in bundle');
    }

    if (!bundleContent.includes('globalThis.unifiedPlatform')) {
      console.warn('⚠️  Warning: globalThis.unifiedPlatform assignment not found in bundle');
    }

    // Create a minified version for production
    if (process.env.NODE_ENV === 'production') {
      console.log('🏗️  Creating minified production bundle...');

      const minifiedResult = await Bun.build({
        entrypoints: [sourcePath],
        outdir: outputDir,
        target: 'browser',
        format: 'esm',
        minify: true,
        sourcemap: 'external',
        naming: {
          entry: 'bundle.min.js'
        },
        define: {
          'process.env.NODE_ENV': JSON.stringify('production'),
          'process.env.API_BASE_URL': JSON.stringify(process.env.API_BASE_URL || '/api/v1'),
          'process.env.WS_URL': JSON.stringify(process.env.WS_URL || 'wss://localhost:3000/ws')
        }
      });

      if (minifiedResult.success) {
        const minifiedPath = join(outputDir, 'bundle.min.js');
        const minifiedContent = await Bun.file(minifiedPath).text();
        console.log(`📊 Minified bundle size: ${(minifiedContent.length / 1024).toFixed(2)} KB`);
        console.log('✅ Minified bundle created');
      }
    }

    console.log('🎉 Unified platform bundle build complete!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Test the bundle in your browser');
    console.log('2. Update HTMLRewriter to inject this bundle');
    console.log('3. Gradually migrate frontend code to use globalThis.unifiedPlatform.*');

  } catch (error) {
    console.error('❌ Build failed:', error);
    process.exit(1);
  }
}

// Run the build if this script is executed directly
if (import.meta.main) {
  buildUnifiedBundle();
}

export { buildUnifiedBundle };