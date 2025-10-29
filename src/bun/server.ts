#!/usr/bin/env bun

/**
 * Unified Betting Platform Server
 *
 * Single-prism architecture unifying:
 * - HTMLRewriter for all pages
 * - Single SQL schema
 * - Unified REST API
 * - WebSocket live-bets
 * - Declarative YAML routing
 */

import YAML from 'bun:yaml';
// Note: HTMLRewriter is not available in Bun 1.3.1, using string replacement instead
// import { createUnifiedRewriter, validateRewriterConfig } from './unified/rewriter';
import { unifiedAPI } from './unified/api';

// Load configuration
const config = YAML.parse(await Bun.file('src/bun/unified/bun.yaml').text());

// Note: Skipping rewriter validation since we're using string replacement
// if (!validateRewriterConfig(config.rewriters)) {
//   console.error('❌ Invalid rewriter configuration');
//   process.exit(1);
// }

console.log('🚀 Starting Unified Betting Platform Server...');
console.log(`📄 Loaded ${config.routes.length} routes from YAML`);
console.log(`🔧 Using string-based HTML transformation (HTMLRewriter not available in Bun 1.3.1)`);

// WebSocket connections for live bets
const liveBetConnections = new Set<WebSocket>();

Bun.serve({
  port: process.env.PORT || 3002,

  async fetch(req) {
    const url = new URL(req.url);

    // ---------- WebSocket live-bets ----------
    if (url.pathname === '/ws/live-bets') {
      if (req.headers.get('upgrade') === 'websocket') {
        return new Response(null, {
          status: 101,
          webSocket: {
            message: (ws: WebSocket, data: string) => {
              console.log('WebSocket message received:', data);
              // Handle incoming messages
            },
            open: (ws: WebSocket) => {
              console.log('WebSocket connection opened');
              liveBetConnections.add(ws);
              // Send welcome message
              ws.send(JSON.stringify({ type: 'connected', message: 'Connected to live bets' }));
            },
            close: (ws: WebSocket) => {
              console.log('WebSocket connection closed');
              liveBetConnections.delete(ws);
            },
            error: (ws: WebSocket, error: Event) => {
              console.error('WebSocket error:', error);
            }
          }
        });
      }
      return new Response('WebSocket upgrade required', { status: 426 });
    }

    // ---------- API routes ----------
    if (url.pathname.startsWith('/api/')) {
      return await unifiedAPI.handleAPIRequest(req);
    }

    // ---------- Static assets ----------
    if (url.pathname.startsWith('/dist/') || url.pathname.startsWith('/static/')) {
      try {
        // For /dist/ files, look in project root; for /static/ files, look in src/bun/
        const filePath = url.pathname.startsWith('/dist/') ? url.pathname.substring(1) : `src/bun${url.pathname}`;
        const file = Bun.file(filePath);
        if (file.exists()) {
          const contentType = getContentType(url.pathname);
          return new Response(file, {
            headers: {
              'content-type': contentType,
              'cache-control': 'public, max-age=31536000' // 1 year for static assets
            }
          });
        }
      } catch (error) {
        console.error('Static file error:', error);
      }
      return new Response('Not found', { status: 404 });
    }

    // ---------- HTML pages with YAML routing ----------
    const route = config.routes.find((r: any) =>
      new RegExp(r.path.replace(/\*/g, '.*')).test(url.pathname)
    );

    if (route) {
      try {
        // Read HTML file
        const htmlFile = Bun.file(`src/bun/${route.html}`);
        if (!htmlFile.exists()) {
          return new Response(`HTML template not found: src/bun/${route.html}`, { status: 404 });
        }

        let html = await htmlFile.text();

        // Generate CSP nonce
        const nonce = crypto.randomUUID();

        // Apply string-based HTML transformation (fallback for Bun 1.3.1)
        html = transformHTML(html, route.rewriter, nonce, config);

        // Build CSP header
        let cspHeader;
        try {
          cspHeader = buildCSPHeader(nonce, config.site?.cspNonce);
        } catch (cspError) {
          console.error('CSP header build error:', cspError);
          cspHeader = "default-src 'self'";
        }

        // Response headers
        const headers: Record<string, string> = {
          'content-type': 'text/html; charset=utf-8',
          'content-security-policy': cspHeader,
        };

        // Add cache control if configured
        if (config.site?.htmlCache) {
          headers['cache-control'] = `public, max-age=${config.site.htmlCache}`;
        }

        return new Response(html, { headers });

      } catch (error) {
        console.error('HTML transformation error:', error);
        return new Response('Internal server error', { status: 500 });
      }
    }

    // ---------- Fallback ----------
    return new Response('Not found', { status: 404 });
  },

  // ---------- WebSocket handling ----------
  websocket: {
    open(ws) {
      console.log('🔌 Live-bets WebSocket connected');
      liveBetConnections.add(ws);

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connected',
        message: 'Connected to live bets stream',
        timestamp: Date.now()
      }));
    },

    message(ws, msg) {
      try {
        const data = JSON.parse(msg.toString());

        // Handle client messages (ACKs, filters, etc.)
        if (data.type === 'ping') {
          ws.send(JSON.stringify({
            type: 'pong',
            timestamp: Date.now()
          }));
        }

        // In production, you'd handle bet filters, subscription preferences, etc.

      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    },

    close(ws) {
      console.log('🔌 Live-bets WebSocket disconnected');
      liveBetConnections.delete(ws);
    }
  }
});

// Get the server instance for WebSocket upgrades
const server = Bun.serve; // This is a workaround - in real Bun this would be different

// ---------- Utility functions ----------

function getContentType(pathname: string): string {
  const ext = pathname.split('.').pop()?.toLowerCase();
  const types: Record<string, string> = {
    'js': 'application/javascript',
    'css': 'text/css',
    'json': 'application/json',
    'html': 'text/html',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    'ico': 'image/x-icon',
    'woff': 'font/woff',
    'woff2': 'font/woff2'
  };
  return types[ext || ''] || 'application/octet-stream';
}

// String-based HTML transformation (fallback for Bun versions without HTMLRewriter)
function transformHTML(html: string, rewriterName: string, nonce: string, config: any): string {
  // Simple approach: always inject the unified bundle
  const bundleScript = `<script type="module" nonce="${nonce}" src="/dist/bundle.js"></script>`;
  const preloadLink = `<link rel="preload" href="/api/v1/unified-schema" as="fetch">`;

  let transformed = html;

  // Inject bundle script into head
  if (transformed.includes('</head>')) {
    transformed = transformed.replace('</head>', `${bundleScript}${preloadLink}</head>`);
  }

  return transformed;
}

function buildCSPHeader(nonce: string, enableNonce = true): string {
  const baseCSP = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'"
  ];

  if (enableNonce) {
    baseCSP[1] = `script-src 'self' 'nonce-${nonce}'`; // Add nonce to script-src
  }

  return baseCSP.join('; ');
}

// ---------- Health monitoring ----------

// Periodic health check
setInterval(async () => {
  try {
    // Check if API is responding
    const apiResponse = await fetch(`http://localhost:3002/api/v1/unified-schema`);
    const apiHealthy = apiResponse.ok;

    // Check WebSocket connections
    const wsCount = liveBetConnections.size;

    if (apiHealthy) {
      console.log(`✅ Health check: API OK, ${wsCount} WebSocket connections`);
    } else {
      console.log('⚠️  Health check: API issues detected');
    }
  } catch (error) {
    console.log('❌ Health check failed:', error.message);
  }
}, 30000); // Every 30 seconds

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');

  // Close WebSocket connections
  for (const ws of liveBetConnections) {
    ws.close(1000, 'Server shutdown');
  }

  process.exit(0);
});

console.log(`🎯 Server running at http://localhost:${process.env.PORT || 3002}`);
console.log(`📊 Unified API at /api/v1/*`);
console.log(`🔌 Live bets WebSocket at /ws/live-bets`);
console.log(`📄 ${config.routes.length} routes configured via YAML`);
console.log(`\n💡 Ready to serve the entire betting platform!`);
