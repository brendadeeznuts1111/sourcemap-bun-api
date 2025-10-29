#!/usr/bin/env bun

// [TOOL][GLOBAL][ENHANCEMENT][PERFORMANCE][SOURCE-MAP-DISCOVERY-01][v1.0][ACTIVE]

import { readdirSync, statSync, existsSync, readFileSync } from 'fs';
import { join, dirname, basename } from 'path';
import { spawn } from 'child_process';
import { fx, generateCurlCommand } from '../src/lib/side-effect';
import { computeHash, parseUrlHash, verifyHash, formatHash, type HashAlgorithm } from '../src/lib/hash';
import {
  loadIndex,
  saveIndex,
  findEntry,
  findEntriesByHash,
  addEntry,
  getIndexPath,
  type IndexFile,
  type IndexEntry
} from '../src/lib/meta';

// Helper functions for ensuring directories exist
async function ensureDirectory(dirPath: string): Promise<void> {
  if (!existsSync(dirPath)) {
    // Use spawn to run mkdir -p
    await new Promise<void>((resolve, reject) => {
      const child = spawn('mkdir', ['-p', dirPath], { stdio: 'inherit' });
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`mkdir failed with code ${code}`));
      });
      child.on('error', reject);
    });
  }
}

async function ensureDirectories(config: DiscoveryConfig): Promise<void> {
  await ensureDirectory(config.chunksDir);
  await ensureDirectory(config.mapsDir);
}

interface SourceMapInfo {
  chunkFile: string;
  sourceMapUrl: string;
  localPath: string;
  size?: number;
  downloaded: boolean;
  valid: boolean;
  lastChecked: number;
}

interface DiscoveryConfig {
  chunksDir: string;
  mapsDir: string;
  baseUrl: string;
  parallelDownloads: number;
  validateMaps: boolean;
  watchMode: boolean;
  watchInterval: number;
  dryRun?: boolean;
  enableHashing?: boolean;
  hashAlgorithm?: HashAlgorithm;
  verifyChecksums?: boolean;
  canonicalizeJson?: boolean;
  proxy?: string;
}

class SourceMapDiscovery {
  private config: DiscoveryConfig;
  private discoveredMaps: Map<string, SourceMapInfo> = new Map();
  private watchTimer?: NodeJS.Timeout;
  private index: IndexFile;
  private indexPath: string;

  constructor(config: Partial<DiscoveryConfig> = {}) {
    this.config = {
      chunksDir: config.chunksDir || 'dist/assets',
      mapsDir: config.mapsDir || 'dist/sourcemaps',
      baseUrl: config.baseUrl || 'http://localhost:3000',
      parallelDownloads: config.parallelDownloads || 10,
      validateMaps: config.validateMaps ?? true,
      watchMode: config.watchMode ?? false,
      watchInterval: config.watchInterval || 5000,
      dryRun: config.dryRun || false,
      enableHashing: config.enableHashing ?? false,
      hashAlgorithm: config.hashAlgorithm || 'sha256',
      verifyChecksums: config.verifyChecksums ?? false,
      canonicalizeJson: config.canonicalizeJson ?? true,
      proxy: config.proxy,
      ...config
    };

    this.indexPath = getIndexPath(this.config.mapsDir);
    this.index = loadIndex(this.indexPath);

    // Set up proxy environment variables if proxy is specified
    if (this.config.proxy) {
      process.env.HTTP_PROXY = this.config.proxy;
      process.env.HTTPS_PROXY = this.config.proxy;
      console.log(`🌐 Proxy configured: ${this.config.proxy}`);
    }
  }

  async discoverAndDownload(): Promise<void> {
    const isDryRun = this.config.dryRun;
    const modeText = isDryRun ? 'DRY RUN' : 'live';

    console.log(`🔍 Starting comprehensive source map discovery (${modeText})...`);
    console.log(`📁 Chunks directory: ${this.config.chunksDir}`);
    console.log(`🗺️  Maps directory: ${this.config.mapsDir}`);
    console.log(`🌐 Base URL: ${this.config.baseUrl}`);
    console.log(`⚡ Parallel downloads: ${this.config.parallelDownloads}`);
    console.log(`✅ Validation: ${this.config.validateMaps ? 'enabled' : 'disabled'}`);
    console.log(`🔐 Hashing: ${this.config.enableHashing ? `${this.config.hashAlgorithm} (${this.config.canonicalizeJson ? 'canonical' : 'raw'})` : 'disabled'}`);
    console.log(`🔍 Checksum verification: ${this.config.verifyChecksums ? 'enabled' : 'disabled'}`);
    console.log(`🌐 Proxy: ${this.config.proxy ? this.config.proxy : 'disabled'}`);
    console.log('');

    try {
      // In dry-run mode, skip directory creation
      if (!isDryRun) {
        await ensureDirectories(this.config);
      }

      // Discover source map URLs from chunk files
      const sourceMapUrls = await this.discoverSourceMapUrls();
      console.log(`📋 Found ${sourceMapUrls.length} source map references`);

      // Convert to SourceMapInfo objects
      const mapInfos = this.createMapInfos(sourceMapUrls);

      if (isDryRun) {
        // Dry-run: show what would be downloaded
        await this.simulateDownloads(mapInfos);
      } else {
        // Live mode: actual parallel downloads
        await this.downloadMapsInParallel(mapInfos);

        // Validate downloaded maps
        if (this.config.validateMaps) {
          await this.validateAllMaps(mapInfos);
        }
      }

      // Save index if hashing is enabled
      if (this.config.enableHashing && !isDryRun) {
        await saveIndex(this.indexPath, this.index);
      }

      // Generate summary report
      this.generateSummaryReport(mapInfos);

      const completionMsg = isDryRun
        ? '✅ Source map discovery dry-run complete!'
        : '✅ Source map discovery and download complete!';
      console.log(completionMsg);

    } catch (error) {
      console.error('❌ Discovery failed:', error);
      process.exit(1);
    }
  }

  // [FUNCTION][IMPLEMENTATION][DRY-RUN][DRY-RUN-01][v1.0][ACTIVE]
  // Simulate downloads without actually fetching files

  private async simulateDownloads(mapInfos: SourceMapInfo[]): Promise<void> {
    const validMaps = mapInfos.filter(info => info.sourceMapUrl);

    if (validMaps.length === 0) {
      console.log('ℹ️  No source maps to simulate downloading');
      return;
    }

    console.log(`🧪 Simulating download of ${validMaps.length} source maps in parallel...`);

    // Split into batches for controlled parallelism (same as real download)
    const batches = this.chunkArray(validMaps, this.config.parallelDownloads);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(`📦 Batch ${i + 1}/${batches.length} (${batch.length} maps) - SIMULATION:`);

      // Simulate parallel processing
      const simulations = batch.map(async (mapInfo) => {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));

        const filename = basename(mapInfo.localPath);
        const fullUrl = mapInfo.sourceMapUrl.startsWith('http')
          ? mapInfo.sourceMapUrl
          : `${this.config.baseUrl}${mapInfo.sourceMapUrl}`;

        if (this.config.enableHashing) {
          // Simulate hash computation
          const mockHash = 'abcd1234' + Math.random().toString(36).substring(2, 6);
          const hashedFilename = `${this.config.hashAlgorithm}_${mockHash}.map`;

          console.log(`  🧪 Would download: ${filename}`);
          console.log(`     From: ${fullUrl}`);
          console.log(`     To: ${hashedFilename} (hash ${mockHash})`);

          // Generate cURL command if trace-curl is enabled
          if (Bun.env.BUN_CONFIG_VERBOSE_FETCH === 'curl') {
            const curlCmd = generateCurlCommand(fullUrl, {});
            console.log(`     curl ${curlCmd}`);
          }
        } else {
          console.log(`  🧪 Would download: ${filename}`);
          console.log(`     From: ${fullUrl}`);
          console.log(`     To: ${mapInfo.localPath}`);

          // Generate cURL command if trace-curl is enabled
          if (Bun.env.BUN_CONFIG_VERBOSE_FETCH === 'curl') {
            const curlCmd = generateCurlCommand(fullUrl, {});
            console.log(`     curl ${curlCmd}`);
          }
        }

        // Mark as "downloaded" for reporting purposes
        mapInfo.downloaded = true;
        mapInfo.valid = true; // Assume valid in dry-run
        mapInfo.size = Math.floor(Math.random() * 50000) + 10000; // Simulate size
      });

      await Promise.all(simulations);
    }

    console.log('✅ Dry-run simulation complete - no files actually downloaded');
  }

  // [FUNCTION][IMPLEMENTATION][PERFORMANCE][PARALLEL-FETCH-01][v1.0][ACTIVE]
  // Replace serial curl loop with Promise.all for ~3× faster performance on 100+ chunks

  private async downloadMapsInParallel(mapInfos: SourceMapInfo[]): Promise<void> {
    const validMaps = mapInfos.filter(info => info.sourceMapUrl);

    if (validMaps.length === 0) {
      console.log('ℹ️  No source maps to download');
      return;
    }

    console.log(`⬇️  Downloading ${validMaps.length} source maps in parallel...`);

    // Split into batches for controlled parallelism
    const batches = this.chunkArray(validMaps, this.config.parallelDownloads);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(`📦 Processing batch ${i + 1}/${batches.length} (${batch.length} maps)`);

      // Promise.all for parallel downloads within each batch
      const downloadPromises = batch.map(async (mapInfo) => {
        try {
          await this.downloadSingleMap(mapInfo);
          console.log(`✅ ${basename(mapInfo.localPath)}`);
        } catch (error) {
          console.log(`❌ ${basename(mapInfo.localPath)}: ${error.message}`);
        }
      });

      await Promise.all(downloadPromises);
    }
  }

  private async downloadSingleMap(mapInfo: SourceMapInfo): Promise<void> {
    let content: string;
    let size: number;
    let checksumVerified = false;

    try {
      // Try HTTP fetch first
      if (mapInfo.sourceMapUrl.startsWith('http')) {
        const response = await fx.fetch(mapInfo.sourceMapUrl);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        content = await response.text();
        size = content.length;
      } else {
        // Handle relative URLs - try local file first, then HTTP
        const localPath = join(this.config.chunksDir, mapInfo.sourceMapUrl);

        if (existsSync(localPath)) {
          // Local file exists
          content = readFileSync(localPath, 'utf-8');
          size = content.length;
        } else {
          // Try HTTP with base URL
          const fullUrl = `${this.config.baseUrl}${mapInfo.sourceMapUrl.startsWith('/') ? '' : '/'}${mapInfo.sourceMapUrl}`;
          const response = await fx.fetch(fullUrl);

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }

          content = await response.text();
          size = content.length;
        }
      }

      mapInfo.size = size;

      // Handle hashing and deduplication
      if (this.config.enableHashing) {
        const hashResult = computeHash(content, this.config.hashAlgorithm, this.config.canonicalizeJson);
        const formattedHash = formatHash(hashResult);
        const existingEntries = findEntriesByHash(this.index, hashResult.hash);

        // Check for URL checksum verification
        if (this.config.verifyChecksums) {
          const urlHash = parseUrlHash(mapInfo.sourceMapUrl);
          if (urlHash) {
            if (urlHash.hash !== hashResult.hash) {
              throw new Error(`Checksum mismatch: expected ${urlHash.hash}, got ${hashResult.hash}`);
            }
            checksumVerified = true;
            console.log(`✅ Checksum verified for ${basename(mapInfo.localPath)}`);
          }
        }

        // Check for existing identical content
        if (existingEntries.length > 0) {
          const existing = existingEntries[0];
          console.log(`⏭️  SKIP ${basename(mapInfo.localPath)} (hash ${hashResult.hash.substring(0, 8)} already stored as ${basename(existing.storedPath)})`);

          // Update index with new URL pointing to existing file
          const entry: IndexEntry = {
            originalUrl: mapInfo.sourceMapUrl,
            originalFilename: basename(mapInfo.localPath),
            hash: hashResult.hash,
            algorithm: hashResult.algorithm,
            storedPath: existing.storedPath,
            size: hashResult.originalSize,
            canonicalSize: hashResult.canonicalSize,
            downloadedAt: Date.now(),
            lastVerified: Date.now(),
            checksumVerified
          };

          addEntry(this.index, entry);
          mapInfo.downloaded = true;
          mapInfo.valid = true;
          mapInfo.lastChecked = Date.now();
          return;
        }

        // New content - hash the filename
        const hashedFilename = `${formattedHash}.map`;
        const hashedPath = join(this.config.mapsDir, hashedFilename);

        // Ensure directory exists
        const dir = dirname(hashedPath);
        await ensureDirectory(dir);

        // Write to file with hashed name using Bun.write for optimal performance
        await Bun.write(hashedPath, content);

        // Add to index
        const entry: IndexEntry = {
          originalUrl: mapInfo.sourceMapUrl,
          originalFilename: basename(mapInfo.localPath),
          hash: hashResult.hash,
          algorithm: hashResult.algorithm,
          storedPath: hashedPath,
          size: hashResult.originalSize,
          canonicalSize: hashResult.canonicalSize,
          downloadedAt: Date.now(),
          lastVerified: Date.now(),
          checksumVerified
        };

        addEntry(this.index, entry);

        console.log(`💾 SAVE ${basename(mapInfo.localPath)} → ${hashedFilename} (hash ${hashResult.hash.substring(0, 8)})`);
        mapInfo.downloaded = true;
        mapInfo.lastChecked = Date.now();

      } else {
        // Original behavior without hashing
        // Ensure directory exists
        const dir = dirname(mapInfo.localPath);
        await ensureDirectory(dir);

        // Write to file using Bun.write for optimal performance
        await Bun.write(mapInfo.localPath, content);
        mapInfo.downloaded = true;
        mapInfo.lastChecked = Date.now();
      }

    } catch (error) {
      mapInfo.downloaded = false;
      throw error;
    }
  }

  // [FUNCTION][IMPLEMENTATION][VALIDATION][MAP-VALIDATION-01][v1.0][ACTIVE]
  // Quick JSON parse + "version": 3 check so corrupt maps are auto-redownloaded

  private async validateAllMaps(mapInfos: SourceMapInfo[]): Promise<void> {
    console.log('🔍 Validating downloaded source maps...');

    const validationPromises = mapInfos
      .filter(info => info.downloaded)
      .map(async (mapInfo) => {
        try {
          const isValid = await this.validateSourceMap(mapInfo.localPath);
          mapInfo.valid = isValid;

          if (!isValid) {
            console.log(`⚠️  Corrupt map: ${basename(mapInfo.localPath)} - will re-download`);
            // Mark for re-download by clearing downloaded flag
            mapInfo.downloaded = false;
          }
        } catch (error) {
          console.log(`❌ Validation failed for ${basename(mapInfo.localPath)}: ${error.message}`);
          mapInfo.valid = false;
          mapInfo.downloaded = false;
        }
      });

    await Promise.all(validationPromises);

    // Re-download invalid maps
    const invalidMaps = mapInfos.filter(info => !info.valid && info.sourceMapUrl);
    if (invalidMaps.length > 0) {
      console.log(`🔄 Re-downloading ${invalidMaps.length} invalid maps...`);
      await this.downloadMapsInParallel(invalidMaps);
    }
  }

  private async validateSourceMap(filePath: string): Promise<boolean> {
    try {
      const content = readFileSync(filePath, 'utf-8');

      // Quick JSON parse
      const map = JSON.parse(content);

      // Version check - source maps should be version 3
      return map.version === 3;

    } catch (error) {
      // JSON parse failed or other error
      return false;
    }
  }

  private async discoverSourceMapUrls(): Promise<string[]> {
    const urls: string[] = [];

    if (!existsSync(this.config.chunksDir)) {
      console.log(`⚠️  Chunks directory not found: ${this.config.chunksDir}`);
      return urls;
    }

    const files = readdirSync(this.config.chunksDir);
    const jsFiles = files.filter(file =>
      file.endsWith('.js') &&
      !file.endsWith('.min.js') &&
      !file.includes('.worker.')
    );

    console.log(`📄 Found ${jsFiles.length} JavaScript chunk files`);

    for (const file of jsFiles) {
      try {
        const filePath = join(this.config.chunksDir, file);
        const content = readFileSync(filePath, 'utf-8');

        // Look for source map comment at the end
        const sourceMapMatch = content.match(/\/\/# sourceMappingURL=(.+)$/m);
        if (sourceMapMatch) {
          urls.push(sourceMapMatch[1]);
        }
      } catch (error) {
        console.log(`⚠️  Could not read chunk file ${file}: ${error.message}`);
      }
    }

    return [...new Set(urls)]; // Remove duplicates
  }

  private createMapInfos(urls: string[]): SourceMapInfo[] {
    return urls.map(url => {
      const filename = basename(url);
      const localPath = join(this.config.mapsDir, filename);


      return {
        chunkFile: '', // Will be populated if we can determine it
        sourceMapUrl: url,
        localPath,
        downloaded: existsSync(localPath),
        valid: false,
        lastChecked: existsSync(localPath) ? statSync(localPath).mtime.getTime() : 0
      };
    });
  }

  private generateSummaryReport(mapInfos: SourceMapInfo[]): void {
    const total = mapInfos.length;
    const downloaded = mapInfos.filter(m => m.downloaded).length;
    const valid = mapInfos.filter(m => m.valid).length;
    const totalSize = mapInfos
      .filter(m => m.size)
      .reduce((sum, m) => sum + (m.size || 0), 0);

    console.log('\n📊 Source Map Discovery Report');
    console.log('=' .repeat(40));
    console.log(`Total maps discovered: ${total}`);
    console.log(`Successfully downloaded: ${downloaded}`);
    console.log(`Valid maps: ${valid}`);
    console.log(`Total size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Success rate: ${total > 0 ? ((downloaded / total) * 100).toFixed(1) : 0}%`);

    if (downloaded < total) {
      console.log('\n❌ Failed downloads:');
      mapInfos.filter(m => !m.downloaded).forEach(m => {
        console.log(`  - ${m.sourceMapUrl}`);
      });
    }
  }

  // [FUNCTION][IMPLEMENTATION][WATCH][LIVE-WATCH-01][v1.0][ACTIVE]
  // Live watch – bun --watch scripts/comprehensive-discovery.ts to re-run discovery when new chunks appear

  startWatchMode(): void {
    console.log('👀 Starting watch mode...');
    console.log(`🔄 Checking for new chunks every ${this.config.watchInterval}ms`);
    console.log('Press Ctrl+C to stop\n');

    this.watchTimer = setInterval(async () => {
      try {
        const sourceMapUrls = await this.discoverSourceMapUrls();
        const newUrls = sourceMapUrls.filter(url => !this.discoveredMaps.has(url));

        if (newUrls.length > 0) {
          console.log(`🆕 Found ${newUrls.length} new source map(s)!`);

          const newMapInfos = this.createMapInfos(newUrls);
          await this.downloadMapsInParallel(newMapInfos);

          if (this.config.validateMaps) {
            await this.validateAllMaps(newMapInfos);
          }

          // Add to discovered maps
          newMapInfos.forEach(info => {
            this.discoveredMaps.set(info.sourceMapUrl, info);
          });

          console.log('✅ New source maps processed\n');
        }
      } catch (error) {
        console.error('❌ Watch mode error:', error);
      }
    }, this.config.watchInterval);
  }

  async stopWatchMode(): Promise<void> {
    if (this.watchTimer) {
      clearInterval(this.watchTimer);
      this.watchTimer = undefined;
      console.log('🛑 Watch mode stopped');
    }

    // Save index on shutdown
    if (this.config.enableHashing) {
      await saveIndex(this.indexPath, this.index);
    }
  }



  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  const watchMode = args.includes('--watch') || args.includes('-w');
  const config: Partial<DiscoveryConfig> = {};

  // Parse additional arguments
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--chunks-dir':
        config.chunksDir = args[i + 1];
        i++;
        break;
      case '--maps-dir':
        config.mapsDir = args[i + 1];
        i++;
        break;
      case '--base-url':
        config.baseUrl = args[i + 1];
        i++;
        break;
      case '--parallel':
        config.parallelDownloads = parseInt(args[i + 1]);
        i++;
        break;
      case '--no-validate':
        config.validateMaps = false;
        break;
      case '--watch':
      case '-w':
        config.watchMode = true;
        break;
    }
  }

  const discovery = new SourceMapDiscovery(config);

  if (watchMode) {
    // Initial discovery
    await discovery.discoverAndDownload();

    // Start watch mode
    discovery.startWatchMode();

    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\nShutting down...');
      discovery.stopWatchMode();
      process.exit(0);
    });

    // Keep the process running
    await new Promise(() => {}); // Never resolves

  } else {
    await discovery.discoverAndDownload();
  }
}

// Run if executed directly
if (import.meta.main) {
  main().catch(console.error);
}

export { SourceMapDiscovery, type SourceMapInfo, type DiscoveryConfig };
