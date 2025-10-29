import { BlockManagerHTMLRewriter } from './block-manager-html-rewriter';

/**
 * Example integration for Bun server with block manager HTML rewriting
 *
 * This shows how to integrate the block manager HTML rewriter into
 * your Bun.serve handler for seamless migration from AMD to ESM
 */

export const createBlockManagerHandler = () => {
  return {
    /**
     * Handle HTML file requests with block manager transformation
     */
    async handleHTMLRequest(filePath: string, options: {
      enableCaching?: boolean;
      cacheTTL?: number;
    } = {}): Promise<Response> {
      try {
        // Read the HTML file
        const file = Bun.file(filePath);
        if (!file.exists()) {
          return new Response('Not found', { status: 404 });
        }

        const html = await file.text();

        // Check if transformation is needed
        if (!BlockManagerHTMLRewriter.containsLegacyScripts(html)) {
          // No legacy scripts found, serve as-is
          return new Response(html, {
            headers: {
              'content-type': 'text/html; charset=utf-8',
            },
          });
        }

        // Transform the HTML
        const result = await BlockManagerHTMLRewriter.transformResponse(html, options);

        // Validate transformation (optional, for debugging)
        const validation = BlockManagerHTMLRewriter.validateTransformation(html, result.transformed);
        if (!validation.success) {
          console.warn('Block manager transformation validation failed:', validation.checks);
        }

        // Return transformed response
        const headers: Record<string, string> = {
          'content-type': 'text/html; charset=utf-8',
          'content-security-policy': result.cspHeader,
        };

        if (result.cacheControl) {
          headers['cache-control'] = result.cacheControl;
        }

        return new Response(result.transformed, { headers });

      } catch (error) {
        console.error('Block manager HTML transformation error:', error);
        return new Response('Internal server error', { status: 500 });
      }
    },

    /**
     * Middleware function for Bun.serve that automatically handles block manager pages
     */
    createMiddleware(publicDir = 'public') {
      return async (req: Request): Promise<Response | null> => {
        const url = new URL(req.url);

        // Skip API routes
        if (url.pathname.startsWith('/api')) {
          return null; // Let API handler process this
        }

        // Handle HTML pages
        if (url.pathname.endsWith('.html') || url.pathname === '/') {
          const filePath = url.pathname === '/'
            ? `${publicDir}/index.html`
            : `${publicDir}${url.pathname}`;

          return this.handleHTMLRequest(filePath, {
            enableCaching: true,
            cacheTTL: 30 // 30 seconds
          });
        }

        // Handle block-manager specific routes
        if (url.pathname.includes('block-manager')) {
          const filePath = `${publicDir}${url.pathname}`;
          return this.handleHTMLRequest(filePath, {
            enableCaching: false // Don't cache block manager pages
          });
        }

        return null; // Let default handler process other files
      };
    }
  };
};

/**
 * Example Bun.serve integration
 */
export const createBunServerWithBlockManager = (options: {
  port?: number;
  publicDir?: string;
  apiHandler?: (req: Request) => Promise<Response>;
}) => {
  const { port = 3002, publicDir = 'public', apiHandler } = options;
  const blockManagerHandler = createBlockManagerHandler();

  return Bun.serve({
    port,
    async fetch(req) {
      const url = new URL(req.url);

      // Try block manager middleware first
      const blockManagerResponse = await blockManagerHandler.createMiddleware(publicDir)(req);
      if (blockManagerResponse) {
        return blockManagerResponse;
      }

      // Handle API routes
      if (apiHandler && url.pathname.startsWith('/api')) {
        return apiHandler(req);
      }

      // Handle static files
      try {
        const filePath = url.pathname === '/' ? '/index.html' : url.pathname;
        const file = Bun.file(`${publicDir}${filePath}`);

        if (!file.exists()) {
          return new Response('Not found', { status: 404 });
        }

        return new Response(file);
      } catch (error) {
        console.error('Static file serving error:', error);
        return new Response('Internal server error', { status: 500 });
      }
    },
  });
};

/**
 * Health check function to verify block manager transformation
 */
export const healthCheckBlockManager = async (baseUrl: string, pagePath: string = '/block-manager.html') => {
  try {
    const response = await fetch(`${baseUrl}${pagePath}`);
    const html = await response.text();

    const checks = {
      noLegacyScripts: !/<script[^>]*src\s*=\s*["'][^"']*(?:blockManager|agent-selector)[^"']*["']/i.test(html),
      hasESMModule: html.includes('type="module"'),
      hasESMBundle: html.includes('/dist/block-manager-bundle.js'),
      hasNonce: html.includes('nonce="'),
      noGsDefine: !/gsDefine\s*\(/i.test(html)
    };

    const allPassed = Object.values(checks).every(Boolean);

    return {
      success: allPassed,
      checks,
      html: allPassed ? '✅ Block manager transformation successful' : '❌ Transformation incomplete'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      html: '❌ Health check failed'
    };
  }
};

