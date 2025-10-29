// [TOOL][DEV][SERVER][ERROR-HANDLING][DEV-SERVER-01][v1.0][ACTIVE]

import { pushMaps, PushOptions } from './push-maps';
import { NetworkDiagnostics } from './network-diagnostics';

/**
 * Development server for testing source map operations
 * Demonstrates Bun 1.3 error handling and development features
 */

export class SourceMapDevServer {
  private port: number;

  constructor(port: number = 3000) {
    this.port = port;
  }

  /**
   * Start the development server with comprehensive error handling
   */
  async start() {
    console.log(`🚀 Starting Source Map Dev Server on http://localhost:${this.port}`);
    console.log(`📖 Visit endpoints:`);
    console.log(`   /test-push - Test push operations`);
    console.log(`   /diagnostics - Network diagnostics`);
    console.log(`   /health - Server health check`);
    console.log(`\n💡 Development mode: Enhanced error pages enabled\n`);

    Bun.serve({
      port: this.port,
      development: true, // Enable Bun's built-in error pages

      async fetch(req: Request) {
        const url = new URL(req.url);

        try {
          switch (url.pathname) {
            case '/':
              return new Response(`
                <!DOCTYPE html>
                <html>
                <head>
                  <title>Source Map Dev Server</title>
                  <style>
                    body { font-family: system-ui; padding: 2rem; }
                    .endpoint { background: #f5f5f5; padding: 1rem; margin: 0.5rem 0; border-radius: 4px; }
                    .method { color: #0066cc; font-weight: bold; }
                  </style>
                </head>
                <body>
                  <h1>🔍 Source Map Development Server</h1>
                  <p>Test source map operations with enhanced error handling</p>

                  <h2>Endpoints</h2>
                  <div class="endpoint">
                    <span class="method">GET</span> /test-push - Test push operations
                  </div>
                  <div class="endpoint">
                    <span class="method">GET</span> /diagnostics - Network diagnostics
                  </div>
                  <div class="endpoint">
                    <span class="method">GET</span> /health - Server health check
                  </div>
                  <div class="endpoint">
                    <span class="method">GET</span> /error-demo - Demonstrate error handling
                  </div>

                  <h2>Features</h2>
                  <ul>
                    <li>🚨 Enhanced error pages in development mode</li>
                    <li>📊 Network diagnostics and monitoring</li>
                    <li>🔧 Push operation testing</li>
                    <li>💡 Real-time error feedback</li>
                  </ul>
                </body>
                </html>
              `, {
                headers: { 'Content-Type': 'text/html' }
              });

            case '/test-push':
              // Simulate a push operation that might fail
              const testOptions: PushOptions = {
                mapsDir: './dist/sourcemaps',
                endpoint: 'https://httpbin.org/post', // Safe test endpoint
                identifier: 'dev-test-' + Date.now(),
                dryRun: true, // Always dry-run for safety
                service: 'generic',
                maxRetries: 1,
                timeout: 5000
              };

              const results = await pushMaps(testOptions);

              return Response.json({
                success: true,
                message: 'Push operation completed (dry-run)',
                results,
                timestamp: new Date().toISOString()
              });

            case '/diagnostics':
              // Run network diagnostics
              const endpoints = [
                'https://httpbin.org',
                'https://jsonplaceholder.typicode.com'
              ];

              const diagnostics = await NetworkDiagnostics.diagnoseMultipleEndpoints(endpoints);

              return Response.json({
                success: true,
                message: 'Network diagnostics completed',
                diagnostics,
                timestamp: new Date().toISOString()
              });

            case '/health':
              return Response.json({
                status: 'healthy',
                server: 'source-map-dev-server',
                version: '1.0.0',
                bunVersion: Bun.version,
                timestamp: new Date().toISOString(),
                features: [
                  'enhanced-error-handling',
                  'network-diagnostics',
                  'push-testing',
                  'development-mode'
                ]
              });

            case '/error-demo':
              // Deliberately throw an error to demonstrate error handling
              throw new Error('This is a deliberate error to demonstrate Bun\'s error handling capabilities');

            default:
              return new Response('Not Found', { status: 404 });
          }

        } catch (error) {
          // This error will be caught by Bun's error handler below
          throw error;
        }
      },

      // Enhanced error handler (supersedes default error page)
      error(error: Error) {
        console.error('🚨 Server Error:', error);

        // Check if it's a development request
        const isDev = process.env.NODE_ENV !== 'production';

        if (isDev) {
          // Return detailed error information
          return new Response(`
            <!DOCTYPE html>
            <html>
            <head>
              <title>Server Error - Development</title>
              <style>
                body { font-family: system-ui; padding: 2rem; background: #f8f9fa; }
                .error { background: white; border: 1px solid #dc3545; border-radius: 8px; padding: 1.5rem; margin: 1rem 0; }
                .error-title { color: #dc3545; margin: 0 0 1rem 0; }
                .stack-trace { background: #f8f9fa; padding: 1rem; border-radius: 4px; font-family: monospace; font-size: 0.9em; overflow-x: auto; }
                .timestamp { color: #6c757d; font-size: 0.9em; }
              </style>
            </head>
            <body>
              <h1>🚨 Server Error</h1>
              <div class="error">
                <h2 class="error-title">Development Error Details</h2>
                <p><strong>Error:</strong> ${error.message}</p>
                <div class="timestamp">Timestamp: ${new Date().toISOString()}</div>
              </div>

              <details>
                <summary>📋 Stack Trace</summary>
                <pre class="stack-trace">${error.stack}</pre>
              </details>

              <p><a href="/">← Back to homepage</a></p>
            </body>
            </html>
          `, {
            status: 500,
            headers: {
              'Content-Type': 'text/html',
              'X-Error-Type': 'development-server-error'
            }
          });
        } else {
          // Production error response
          return new Response(JSON.stringify({
            error: 'Internal Server Error',
            timestamp: new Date().toISOString(),
            path: 'unknown'
          }), {
            status: 500,
            headers: {
              'Content-Type': 'application/json',
              'X-Error-Type': 'production-server-error'
            }
          });
        }
      }
    });
  }

  /**
   * Stop the development server
   */
  stop() {
    console.log('🛑 Stopping Source Map Dev Server');
    // Bun.serve() handles cleanup automatically
  }
}

// CLI runner for the dev server
if (import.meta.main) {
  const port = parseInt(process.argv[2] || '3000');
  const server = new SourceMapDevServer(port);

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n👋 Shutting down gracefully...');
    server.stop();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n👋 Received SIGTERM, shutting down...');
    server.stop();
    process.exit(0);
  });

  server.start().catch(error => {
    console.error('❌ Failed to start dev server:', error);
    process.exit(1);
  });
}
