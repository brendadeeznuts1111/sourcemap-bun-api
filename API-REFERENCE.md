# Source Map Discovery API Reference

Complete API documentation for the source map discovery, processing, and deployment system.

## Table of Contents

- [Core Interfaces](#core-interfaces)
- [Discovery Functions](#discovery-functions)
- [Push & Deployment](#push--deployment)
- [Hashing & Deduplication](#hashing--deduplication)
- [Telemetry & Monitoring](#telemetry--monitoring)
- [Network Diagnostics](#network-diagnostics)
- [Error Handling](#error-handling)
- [Configuration](#configuration)
- [CLI Reference](#cli-reference)
- [Integration Examples](#integration-examples)

## Core Interfaces

### `DiscoveryConfig`

Configuration for source map discovery operations.

```typescript
interface DiscoveryConfig {
  /** Directory containing JavaScript chunks */
  chunksDir: string;

  /** Directory to store discovered source maps */
  mapsDir: string;

  /** Base URL for resolving source map URLs */
  baseUrl?: string;

  /** Maximum parallel downloads */
  parallel?: number;

  /** Enable validation of downloaded maps */
  validate?: boolean;

  /** Enable live watch mode */
  watchMode?: boolean;

  /** Enable content hashing and deduplication */
  enableHashing?: boolean;

  /** Hash algorithm ('sha256' | 'md5') */
  hashAlgorithm?: 'sha256' | 'md5';

  /** Verify checksums from URL parameters */
  verifyChecksums?: boolean;

  /** Skip JSON canonicalization for hashing */
  noCanonicalize?: boolean;

  /** HTTP proxy URL */
  proxy?: string;

  /** Dry run mode */
  dryRun?: boolean;
}
```

### `SourceMapRecord`

Represents a processed source map entry.

```typescript
interface SourceMapRecord {
  /** Content hash of the source map */
  contentHash: string;

  /** Array of source file names */
  sources: string[];

  /** Size in bytes */
  sizeBytes: number;

  /** Action performed ('stored' | 'deduped' | 'downloaded' | 'validated') */
  action: 'stored' | 'deduped' | 'downloaded' | 'validated';
}
```

### `PushOptions`

Configuration for pushing source maps to external services.

```typescript
interface PushOptions {
  /** Directory containing source maps to push */
  mapsDir: string;

  /** Target endpoint URL */
  endpoint: string;

  /** Release/build identifier */
  identifier?: string;

  /** Build identifier */
  buildId?: string;

  /** Dry run mode */
  dryRun?: boolean;

  /** Maximum retry attempts */
  maxRetries?: number;

  /** Request timeout in milliseconds */
  timeout?: number;

  /** Service type for field mapping */
  service?: 'sentry' | 'datadog' | 'backtrace' | 'generic';

  /** Custom User-Agent string */
  userAgent?: string;
}
```

### `PushResult`

Result of a source map push operation.

```typescript
interface PushResult {
  /** Source map filename */
  name: string;

  /** HTTP status code */
  status: number;

  /** Success flag */
  success: boolean;

  /** Error message if failed */
  error?: string;
}
```

### `HashResult`

Result of content hashing operation.

```typescript
interface HashResult {
  /** Generated hash string */
  hash: string;

  /** Hash algorithm used */
  algorithm: 'sha256' | 'md5';

  /** Original content size in bytes */
  originalSize: number;

  /** Canonicalized size (if applicable) */
  canonicalSize?: number;
}
```

## Discovery Functions

### `discoverSourceMaps(config: DiscoveryConfig): Promise<SourceMapRecord[]>`

Discovers and downloads source maps from JavaScript chunks.

**Parameters:**
- `config` - Discovery configuration

**Returns:** Promise resolving to array of processed source map records

**Example:**
```typescript
import { discoverSourceMaps } from './src/lib/discovery';

const results = await discoverSourceMaps({
  chunksDir: './dist/assets',
  mapsDir: './dist/sourcemaps',
  baseUrl: 'https://cdn.example.com',
  parallel: 10,
  validate: true,
  enableHashing: true
});

console.log(`Discovered ${results.length} source maps`);
```

### `validateSourceMap(content: string): Promise<boolean>`

Validates source map JSON content.

**Parameters:**
- `content` - Source map JSON string

**Returns:** Promise resolving to validation result

**Example:**
```typescript
const isValid = await validateSourceMap(sourceMapContent);
if (!isValid) {
  console.error('Invalid source map format');
}
```

### `extractSourceMapUrl(jsContent: string): string | null`

Extracts source map URL from JavaScript source code.

**Parameters:**
- `jsContent` - JavaScript file content

**Returns:** Source map URL or null if not found

**Example:**
```typescript
const mapUrl = extractSourceMapUrl(jsFileContent);
if (mapUrl) {
  console.log('Found source map:', mapUrl);
}
```

## Push & Deployment

### `pushMaps(options: PushOptions): Promise<PushResult[]>`

Pushes source maps to external crash reporting services.

**Parameters:**
- `options` - Push configuration

**Returns:** Promise resolving to array of push results

**Example:**
```typescript
import { pushMaps } from './src/lib/push-maps';

const results = await pushMaps({
  mapsDir: './dist/sourcemaps',
  endpoint: 'https://sentry.io/api/0/projects/myorg/maps/upload',
  identifier: 'v1.2.3-prod',
  buildId: 'build-456',
  service: 'sentry',
  maxRetries: 3,
  timeout: 30000
});

const successCount = results.filter(r => r.success).length;
console.log(`Successfully pushed ${successCount}/${results.length} maps`);
```

### `validatePushEndpoint(endpoint: string): boolean`

Validates push endpoint URL format.

**Parameters:**
- `endpoint` - URL string to validate

**Returns:** Boolean indicating if URL is valid

**Example:**
```typescript
if (!validatePushEndpoint(endpointUrl)) {
  throw new Error('Invalid push endpoint URL');
}
```

## Hashing & Deduplication

### `computeHash(content: string, algorithm?, canonicalize?): HashResult`

Computes hash of content with optional canonicalization.

**Parameters:**
- `content` - Content to hash
- `algorithm` - Hash algorithm ('sha256' | 'md5', default: 'sha256')
- `canonicalize` - Enable JSON canonicalization (default: true)

**Returns:** Hash result object

**Example:**
```typescript
import { computeHash } from './src/lib/hash';

const result = computeHash(sourceMapContent, 'sha256', true);
console.log(`Hash: ${result.hash} (${result.algorithm})`);
```

### `verifyHash(content: string, expectedHash: string, algorithm: string, canonicalize?: boolean): boolean`

Verifies content against expected hash.

**Parameters:**
- `content` - Content to verify
- `expectedHash` - Expected hash string
- `algorithm` - Hash algorithm used
- `canonicalize` - Enable JSON canonicalization

**Returns:** Boolean indicating if hash matches

**Example:**
```typescript
const isValid = verifyHash(content, expectedHash, 'sha256');
if (!isValid) {
  throw new Error('Content hash verification failed');
}
```

### `parseUrlHash(url: string): { hash: string; algorithm: string } | null`

Extracts hash from URL parameters (e.g., `?v=sha256:abc123`).

**Parameters:**
- `url` - URL string to parse

**Returns:** Hash info object or null if not found

**Example:**
```typescript
const hashInfo = parseUrlHash('https://cdn.com/app.js.map?v=sha256:abc123');
if (hashInfo) {
  console.log(`Found ${hashInfo.algorithm} hash: ${hashInfo.hash}`);
}
```

## Telemetry & Monitoring

### `tel.log(record: SourceMapRecord, action?: string): void`

Logs structured telemetry data.

**Parameters:**
- `record` - Source map record to log
- `action` - Override action type

**Example:**
```typescript
import { tel } from './src/telemetry/console-telemetry';

tel.log({
  contentHash: 'sha256_abc123',
  sources: ['app.js', 'utils.js'],
  sizeBytes: 8120,
  action: 'stored'
}, 'custom_action');
```

### `tel.hashResult(result: HashResult, operation: string): void`

Logs hash operation telemetry.

**Parameters:**
- `result` - Hash result object
- `operation` - Operation description

### `tel.pushResult(endpoint: string, fileCount: number, successCount: number, duration: number): void`

Logs push operation telemetry.

**Parameters:**
- `endpoint` - Target endpoint URL
- `fileCount` - Total files processed
- `successCount` - Successfully uploaded files
- `duration` - Operation duration in milliseconds

## Network Diagnostics

### `NetworkDiagnostics.diagnoseConnection(hostname: string, port?: number): Promise<ConnectionInfo>`

Diagnoses network connectivity to a host.

**Parameters:**
- `hostname` - Target hostname
- `port` - Target port (default: 443)

**Returns:** Promise resolving to connection information

**Example:**
```typescript
import { NetworkDiagnostics } from './src/lib/network-diagnostics';

const info = await NetworkDiagnostics.diagnoseConnection('sentry.io', 443);
console.log(`Connected: ${info.success}, Local: ${info.localAddress}:${info.localPort}`);
```

### `NetworkDiagnostics.diagnoseMultipleEndpoints(endpoints: string[]): Promise<ConnectionInfo[]>`

Tests connectivity to multiple endpoints.

**Parameters:**
- `endpoints` - Array of endpoint URLs

**Returns:** Promise resolving to array of connection results

### `NetworkDiagnostics.fetchWithDiagnostics(url: string, options?: RequestInit): Promise<Response>`

Enhanced fetch with connection diagnostics.

**Parameters:**
- `url` - Target URL
- `options` - Fetch options

**Returns:** Promise resolving to fetch response

## Error Handling

### Enhanced Error Context

Push operations include detailed error information:

```typescript
try {
  await pushMaps(options);
} catch (error: any) {
  console.error('Push failed:', error.message);
  console.error('Status code:', error.statusCode);
  console.error('Endpoint:', error.endpoint);
  console.error('Attempt:', `${error.attempt}/${error.maxRetries}`);
}
```

### AbortController Integration

All network operations support timeout cancellation:

```typescript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 30000);

try {
  const response = await fetch(url, {
    signal: controller.signal
  });
} finally {
  clearTimeout(timeoutId);
}
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MAP_IDENTIFIER` | Release identifier | - |
| `BUILD_ID` | Build identifier | - |
| `BUN_USER_AGENT` | HTTP User-Agent | `Bun-SMD/2.0` |
| `NODE_ENV` | Environment mode | `development` |
| `BUN_CONSOLE_DEPTH` | Console inspection depth | `2` |

### CLI Configuration

```bash
# Discovery options
--chunks-dir <path>     # JavaScript chunks directory
--maps-dir <path>       # Source maps output directory
--base-url <url>        # Base URL for map resolution
--parallel <n>          # Parallel download limit
--validate              # Enable map validation
--watch                 # Enable watch mode
--enable-hashing        # Enable content hashing
--hash-algorithm <alg>  # Hash algorithm (sha256|md5)
--verify-checksums      # Verify URL checksums
--proxy <url>           # HTTP proxy URL

# Push options
--push <url>            # Push endpoint URL
--identifier <id>       # Release identifier
--build-id <id>         # Build identifier
--service <type>        # Service type (sentry|datadog|backtrace|generic)
--max-retries <n>       # Retry attempts
--timeout <ms>          # Request timeout
--user-agent <str>      # Custom User-Agent

# General options
--dry-run               # Dry run mode
--trace                 # Enable network tracing
--trace-curl            # Show cURL commands
--help                  # Show help
```

## CLI Reference

### Main Commands

```bash
# Discover source maps
bun run smd --chunks-dir ./dist/assets --maps-dir ./dist/sourcemaps

# Push to crash reporting
bun run smd --push https://sentry.io/api/... --identifier "v1.2.3"

# Watch mode
bun run smd --watch --push https://sentry.io/api/...

# Dry run testing
bun run smd --dry-run --push https://sentry.io/api/... --identifier "test"
```

### Package Scripts

```bash
# Discovery variants
bun run discover                    # Basic discovery
bun run discover:watch              # Watch mode
bun run discover:dry                # Dry run
bun run discover:fast               # High parallelism
bun run discover:hash               # With hashing
bun run discover:hash-verify        # With checksum verification

# Push variants
bun run discover:push               # Basic push
bun run discover:push:staging       # Staging identifier
bun run discover:push:prod          # Production identifier
bun run discover:push:ci            # CI environment
bun run discover:push:sentry        # Sentry service

# Testing & benchmarking
bun run bench:collision             # Hash collision testing
bun run test:stress                 # Stress testing
bun run build:standalone            # Build binary

# Demos
bun run demo:quickstart             # Complete kit demo
bun run demo:bun13-network          # Network features
bun run demo:error-handling         # Error handling
bun run dev:server                  # Development server
```

## Integration Examples

### CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy & Upload Maps

on:
  deployment:
    environment: production

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: oven-sh/setup-bun@v2

      - name: Build application
        run: bun run build

      - name: Discover & push source maps
        env:
          SENTRY_URL: ${{ secrets.SENTRY_URL }}
          SENTRY_TOKEN: ${{ secrets.SENTRY_TOKEN }}
        run: |
          bun run discover --enable-hashing --verify-checksums
          bun run discover:push:sentry --build-id "${{ github.run_id }}"
```

### Programmatic Usage

```typescript
import { discoverSourceMaps, pushMaps } from './src/lib';

// Discover maps
const maps = await discoverSourceMaps({
  chunksDir: './dist/assets',
  mapsDir: './dist/sourcemaps',
  enableHashing: true,
  validate: true
});

// Push to service
const results = await pushMaps({
  mapsDir: './dist/sourcemaps',
  endpoint: process.env.SENTRY_URL!,
  identifier: `v${require('./package.json').version}`,
  service: 'sentry',
  maxRetries: 3
});

console.log(`Processed ${maps.length} maps, ${results.filter(r => r.success).length} uploaded`);
```

### Custom Integration

```typescript
import { computeHash, tel } from './src/lib';

// Custom processing pipeline
async function processSourceMaps(files: string[]) {
  for (const file of files) {
    const content = await Bun.file(file).text();

    // Compute hash
    const hashResult = computeHash(content, 'sha256');

    // Log telemetry
    tel.hashResult(hashResult, 'custom_processing');

    // Custom logic...
    console.log(`Processed ${file}: ${hashResult.hash}`);
  }
}
```

### Error Handling

```typescript
import { pushMaps } from './src/lib/push-maps';

try {
  const results = await pushMaps({
    mapsDir: './dist/sourcemaps',
    endpoint: 'https://api.sentry.io/...',
    identifier: 'v1.2.3',
    service: 'sentry'
  });

  const failed = results.filter(r => !r.success);
  if (failed.length > 0) {
    console.error(`${failed.length} maps failed to upload`);
    failed.forEach(f => console.error(`  ${f.name}: ${f.error}`));
  }

} catch (error: any) {
  console.error('Push operation failed:', error.message);
  if (error.statusCode) {
    console.error(`HTTP ${error.statusCode} from ${error.endpoint}`);
  }
}
```

---

**API Version:** 2.0
**Bun Compatibility:** 1.3+
**License:** MIT
**Repository:** https://github.com/brendadeeznuts1111/api-plive-setup-discovery-bun
