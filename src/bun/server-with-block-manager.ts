#!/usr/bin/env bun

/**
 * Example Bun server with Block Manager HTML Rewriter integration
 * This demonstrates how to seamlessly migrate from AMD to ESM bundles
 */

import { BlockManagerHTMLRewriter } from '../api/services/block-manager-html-rewriter';
import { createBlockManagerHandler } from '../api/services/block-manager-integration';

// Import your API routes (adjust path as needed)
import { apiRouter } from '../api/routes/api-router';

const blockManagerHandler = createBlockManagerHandler();

const server = Bun.serve({
  port: 3002,
  async fetch(req) {
    const url = new URL(req.url);

    // API routes - untouched
    if (url.pathname.startsWith('/api')) {
      // Convert to Express-like response for your existing API
      // This is a simplified example - adapt to your actual API structure
      return new Response('API response', { status: 200 });
    }

    // Static files (JS/CSS/images)
    if (url.pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2)$/)) {
      try {
        const file = Bun.file(`public${url.pathname}`);
        if (file.exists()) {
          const contentType = getContentType(url.pathname);
          return new Response(file, {
            headers: { 'content-type': contentType }
          });
        }
      } catch (error) {
        console.error('Static file error:', error);
      }
      return new Response('Not found', { status: 404 });
    }

    // HTML pages with block manager transformation
    if (url.pathname.endsWith('.html') || url.pathname === '/') {
      const filePath = url.pathname === '/'
        ? 'public/index.html'
        : `public${url.pathname}`;

      try {
        // Use the block manager handler for HTML transformation
        return await blockManagerHandler.handleHTMLRequest(filePath, {
          enableCaching: true,
          cacheTTL: 30 // Cache for 30 seconds
        });
      } catch (error) {
        console.error('HTML transformation error:', error);
        return new Response('Internal server error', { status: 500 });
      }
    }

    // Fallback for other files
    try {
      const file = Bun.file(`public${url.pathname}`);
      if (file.exists()) {
        return new Response(file);
      }
    } catch (error) {
      // File doesn't exist
    }

    return new Response('Not found', { status: 404 });
  },
});

// Helper function to get content type
function getContentType(pathname: string): string {
  const ext = pathname.split('.').pop()?.toLowerCase();
  const types: Record<string, string> = {
    'js': 'application/javascript',
    'css': 'text/css',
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

console.log(`🚀 Server running on http://localhost:${server.port}`);
console.log(`📦 Block Manager bundle served from /dist/block-manager-bundle.js`);
console.log(`🔄 HTML pages automatically rewritten for ESM migration`);

// Health check endpoint for monitoring
setInterval(async () => {
  try {
    const response = await fetch(`http://localhost:${server.port}/`);
    if (response.ok) {
      const html = await response.text();
      const hasESM = html.includes('type="module"');
      const hasCSP = response.headers.get('content-security-policy')?.includes('nonce-');

      if (hasESM && hasCSP) {
        console.log('✅ Block Manager transformation active');
      } else {
        console.log('⚠️  Block Manager transformation may not be working');
      }
    }
  } catch (error) {
    // Server might not be ready yet
  }
}, 30000); // Check every 30 seconds

export default server;

