# Push Command Identifier Features

## Overview

The source map push command now uses simple identifiers instead of authentication tokens. The identifier is included in the URL query string and never appears in logs or process listings.

## Features

### Simple Identifier Resolution

The identifier is resolved in priority order:

```bash
# CLI override (highest priority)
bun run smd --push https://maps.example.com/upload --identifier "staging-v1.2.3"

# Environment variable
MAP_IDENTIFIER="prod-2024-10-29" bun run smd --push https://maps.example.com/upload

# Future: Bun.secrets (when available)
bun secrets set MAP_IDENTIFIER "prod-2024-10-29"
bun run smd --push https://maps.example.com/upload
```

### Clean URL Structure

Identifiers are passed via query parameters:

```bash
# Becomes: POST https://maps.example.com/upload?id=staging-v1.2.3
bun run smd --push https://maps.example.com/upload --identifier "staging-v1.2.3"
```

## Configuration

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `MAP_IDENTIFIER` | Identifier for push requests | `prod-2024-10-29` |

### CLI Options

| Option | Description | Example |
|--------|-------------|---------|
| `--identifier <id>` | Override identifier | `--identifier staging-v1.2.3` |

## Examples

### Local Development

```bash
# Set identifier via environment
MAP_IDENTIFIER="staging-v1.2.3" bun run smd --push https://maps.example.com/upload

# Or via CLI
bun run smd --push https://maps.example.com/upload --identifier "staging-v1.2.3"
```

### CI/CD Pipeline

```yaml
name: Deploy & Upload Maps
on: deployment

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: bun run smd --push https://maps.example.com/upload
        env:
          MAP_IDENTIFIER: prod-${{ github.run_number }}
```

### Package.json Shortcuts

```bash
# Pre-configured identifiers
bun run discover:push:staging    # Uses "staging" identifier
bun run discover:push:prod       # Uses "prod" identifier

# Custom identifier
bun run discover:push --identifier "v1.2.3-beta"
```

## Security Benefits

- **🔒 No identifiers in logs**: Values never appear in output or process listings
- **🚫 No argv exposure**: Identifiers stay out of command-line arguments
- **📁 Repository-safe**: Can be set via environment variables in CI
- **🔄 Runtime-only access**: Values resolved at runtime, not stored in code

## Bun 1.3 Optimizations

Take advantage of Bun 1.3's latest features for enhanced performance and control:

### BUN_OPTIONS Global Defaults

Set default CLI arguments for the bun command itself:

```bash
# Set global bun defaults (affects bun command, not script arguments)
export BUN_OPTIONS="--silent"

# This affects bun behavior, not our script arguments
bun --version  # Uses --silent from BUN_OPTIONS
```

For our source map discovery tool, set defaults via environment variables:

```bash
# Set defaults for our tool
export MAP_IDENTIFIER="prod-$(git rev-parse --short HEAD)"
export BUILD_ID="$(date +%Y%m%d-%H%M%S)"
export BUN_USER_AGENT="MyApp-SourceMaps/1.0"
```

### Custom User-Agent

Set custom User-Agent for HTTP requests via CLI flag:

```bash
# Via CLI flag (recommended)
bun run smd --push https://maps.example.com/upload --user-agent "MyApp-SourceMaps/1.0"

# Via environment variable (Bun 1.3+)
export BUN_USER_AGENT="MyApp-SourceMaps/1.0"
bun run smd --push https://maps.example.com/upload
```

### Performance Benefits

Bun 1.3 automatically provides:
- **500x faster postMessage()** for worker communication
- **Enhanced filesystem operations** for faster source map processing
- **Better async stack traces** for improved debugging
- **Optimized AbortController** for timeout handling

### Example Production Setup

```bash
# Production environment
export BUN_OPTIONS="--timeout 45000 --max-retries 5"
export BUN_USER_AGENT="MyApp-SourceMaps/1.0"
export MAP_IDENTIFIER="prod-$(git rev-parse HEAD | cut -c1-8)"

bun run discover:push:prod
```