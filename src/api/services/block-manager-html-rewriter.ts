import { HTMLRewriterService } from './html-rewriter-service';

export class BlockManagerHTMLRewriter {
  private static cspNonce: string;

  /**
   * Initialize CSP nonce for the request
   */
  static setCSPNonce(nonce: string = crypto.randomUUID()) {
    this.cspNonce = nonce;
  }

  /**
   * Get current CSP nonce
   */
  static getCSPNonce(): string {
    return this.cspNonce || '__CSP_NONCE__';
  }

  /**
   * Transform legacy block-manager HTML to use new ESM bundle
   * This replaces AMD gsDefine scripts with modern ESM imports
   */
  static transformBlockManagerHTML(html: string): string {
    let transformed = html;

    // 1. Remove old AMD bundles (blockManager and agent-selector scripts)
    transformed = this.removeLegacyAMDScripts(transformed);

    // 2. Inject new ESM bundle in head with module type and nonce
    transformed = this.injectESMBundle(transformed);

    // 3. Rewrite any inline gsDefine calls to import()
    transformed = this.rewriteGsDefineCalls(transformed);

    return transformed;
  }

  /**
   * Remove legacy AMD script tags
   */
  private static removeLegacyAMDScripts(html: string): string {
    // Remove script tags that reference blockManager or agent-selector
    return html.replace(
      /<script[^>]*src\s*=\s*["'][^"']*(?:blockManager|agent-selector)[^"']*["'][^>]*><\/script>/gi,
      ''
    );
  }

  /**
   * Inject the new ESM bundle with proper attributes
   */
  private static injectESMBundle(html: string): string {
    const esmScript = `<script type="module" nonce="${this.getCSPNonce()}" src="/dist/block-manager-bundle.js"></script>`;

    // Inject into head tag, before closing </head>
    return html.replace(
      /(<\/head>)/i,
      `  ${esmScript}\n$1`
    );
  }

  /**
   * Rewrite inline gsDefine calls to modern import() statements
   */
  private static rewriteGsDefineCalls(html: string): string {
    // Replace gsDefine("moduleName", ...) with import() calls
    return html.replace(
      /gsDefine\s*\(\s*["']([^"']+)["']\s*,/g,
      `import("/dist/block-manager-bundle.js").then(m => m.$1 && m.$1());`
    );
  }

  /**
   * Generate CSP header with nonce for secure script execution
   */
  static generateCSPHeader(): string {
    const nonce = this.getCSPNonce();
    return `script-src 'self' 'nonce-${nonce}'; object-src 'none'; base-uri 'self';`;
  }

  /**
   * Full transformation pipeline for block manager pages
   */
  static async transformResponse(html: string, options: {
    enableCaching?: boolean;
    cacheTTL?: number;
  } = {}): Promise<{
    transformed: string;
    cspHeader: string;
    cacheControl?: string;
  }> {
    // Generate new nonce for this request
    this.setCSPNonce();

    // Transform HTML
    const transformed = this.transformBlockManagerHTML(html);

    // Generate CSP header
    const cspHeader = this.generateCSPHeader();

    const result: any = {
      transformed,
      cspHeader
    };

    // Add cache control if enabled
    if (options.enableCaching) {
      const ttl = options.cacheTTL || 30; // 30 seconds default
      result.cacheControl = `public, max-age=${ttl}`;
    }

    return result;
  }

  /**
   * Check if HTML contains legacy AMD scripts (for conditional processing)
   */
  static containsLegacyScripts(html: string): boolean {
    return /<script[^>]*src\s*=\s*["'][^"']*(?:blockManager|agent-selector)[^"']*["']/i.test(html) ||
           /gsDefine\s*\(/i.test(html);
  }

  /**
   * Validate that transformation was successful
   */
  static validateTransformation(original: string, transformed: string): {
    success: boolean;
    checks: {
      legacyScriptsRemoved: boolean;
      esmBundleInjected: boolean;
      gsDefineRewritten: boolean;
      noncePresent: boolean;
    };
  } {
    const checks = {
      legacyScriptsRemoved: !this.containsLegacyScripts(transformed),
      esmBundleInjected: transformed.includes('type="module"') && transformed.includes('/dist/block-manager-bundle.js'),
      gsDefineRewritten: !/gsDefine\s*\(/i.test(transformed),
      noncePresent: transformed.includes(`nonce="${this.getCSPNonce()}"`)
    };

    return {
      success: Object.values(checks).every(Boolean),
      checks
    };
  }
}

// Export for use in Bun.serve
export const createBlockManagerRewriter = () => ({
  transform: BlockManagerHTMLRewriter.transformBlockManagerHTML.bind(BlockManagerHTMLRewriter),
  transformResponse: BlockManagerHTMLRewriter.transformResponse.bind(BlockManagerHTMLRewriter),
  containsLegacyScripts: BlockManagerHTMLRewriter.containsLegacyScripts.bind(BlockManagerHTMLRewriter),
  validateTransformation: BlockManagerHTMLRewriter.validateTransformation.bind(BlockManagerHTMLRewriter),
  setCSPNonce: BlockManagerHTMLRewriter.setCSPNonce.bind(BlockManagerHTMLRewriter),
  generateCSPHeader: BlockManagerHTMLRewriter.generateCSPHeader.bind(BlockManagerHTMLRewriter)
});

