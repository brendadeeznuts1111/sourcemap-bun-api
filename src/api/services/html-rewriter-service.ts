// Note: HTMLRewriter is not available in Bun 1.3.1, using regex-based parsing instead
// For Bun 1.1+, HTMLRewriter would be available from 'bun'

export class HTMLRewriterService {
  /**
   * Extract sports data from HTML using regex parsing
   * This is useful for parsing betting platform HTML content
   */
  static extractSportsData(html: string): { id: string; name: string }[] {
    const sports: { id: string; name: string }[] = [];

    // Match option tags within sport filter select
    const sportRegex = /<option[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/gi;
    let match;

    while ((match = sportRegex.exec(html)) !== null) {
      const [, value, text] = match;
      if (value && text && value !== '' && text.trim()) {
        sports.push({
          id: value,
          name: text.trim()
        });
      }
    }

    return sports;
  }

  /**
   * Extract live event data from betting platform HTML using regex
   */
  static extractLiveEvents(html: string): any[] {
    const events: any[] = [];

    // Match elements with data-event-id attribute
    const eventRegex = /<[^>]*data-event-id="([^"]*)"[^>]*(?:data-sport-id="([^"]*)")?[^>]*(?:data-team1="([^"]*)")?[^>]*(?:data-team2="([^"]*)")?[^>]*>(.*?)<\/[^>]+>/gi;
    let match;

    while ((match = eventRegex.exec(html)) !== null) {
      const [, eventId, sportId, team1, team2, content] = match;
      if (eventId) {
        events.push({
          id: eventId,
          sportId,
          team1,
          team2,
          content: content.trim()
        });
      }
    }

    return events;
  }

  /**
   * Clean and sanitize HTML content for safe display using regex
   */
  static sanitizeHTML(html: string): string {
    let sanitized = html;

    // Remove script tags
    sanitized = sanitized.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');

    // Remove style tags
    sanitized = sanitized.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

    // Remove onclick attributes
    sanitized = sanitized.replace(/\s+onclick\s*=\s*["'][^"']*["']/gi, '');

    // Remove onload attributes
    sanitized = sanitized.replace(/\s+onload\s*=\s*["'][^"']*["']/gi, '');

    // Remove other event handlers
    sanitized = sanitized.replace(/\s+on\w+\s*=\s*["'][^"']*["']/gi, '');

    return sanitized;
  }

  /**
   * Transform betting platform URLs to use CDN or proxy domains using regex
   */
  static transformBettingURLs(html: string, baseUrl: string, cdnDomain?: string): string {
    let transformed = html;

    // Transform img src attributes
    transformed = transformed.replace(
      /<img([^>]*?)src\s*=\s*["']([^"']*)["']([^>]*?)>/gi,
      (match, before, src, after) => {
        let newSrc = src;
        if (!src.startsWith('http') && !src.startsWith('//')) {
          // Relative URL - make absolute
          newSrc = `${baseUrl}${src}`;
        } else if (cdnDomain && src.startsWith(baseUrl)) {
          // Replace with CDN domain
          const relativePath = src.replace(baseUrl, '');
          newSrc = `${cdnDomain}${relativePath}`;
        }
        return `<img${before}src="${newSrc}"${after}>`;
      }
    );

    // Transform link href attributes
    transformed = transformed.replace(
      /<link([^>]*?)href\s*=\s*["']([^"']*)["']([^>]*?)>/gi,
      (match, before, href, after) => {
        let newHref = href;
        if (!href.startsWith('http') && !href.startsWith('//')) {
          newHref = `${baseUrl}${href}`;
        }
        return `<link${before}href="${newHref}"${after}>`;
      }
    );

    return transformed;
  }

  /**
   * Extract table data from HTML tables (useful for odds parsing) using regex
   */
  static extractTableData(html: string, tableSelector: string = 'table'): any[] {
    const tables: any[] = [];

    // Find all tables
    const tableRegex = new RegExp(`<${tableSelector}[^>]*>(.*?)</${tableSelector}>`, 'gi');
    let tableMatch;

    while ((tableMatch = tableRegex.exec(html)) !== null) {
      const tableContent = tableMatch[1];
      const table: any = { headers: [], rows: [] };

      // Extract headers
      const headerRegex = /<th[^>]*>(.*?)<\/th>/gi;
      let headerMatch;
      while ((headerMatch = headerRegex.exec(tableContent)) !== null) {
        table.headers.push(headerMatch[1].trim());
      }

      // Extract rows
      const rowRegex = /<tr[^>]*>(.*?)<\/tr>/gi;
      let rowMatch;
      while ((rowMatch = rowRegex.exec(tableContent)) !== null) {
        const rowContent = rowMatch[1];
        const cells: string[] = [];

        // Extract cells (td or th)
        const cellRegex = /<(?:td|th)[^>]*>(.*?)<\/(?:td|th)>/gi;
        let cellMatch;
        while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
          cells.push(cellMatch[1].trim());
        }

        if (cells.length > 0) {
          table.rows.push(cells);
        }
      }

      if (table.headers.length > 0 || table.rows.length > 0) {
        tables.push(table);
      }
    }

    return tables;
  }

  /**
   * Add tracking or analytics attributes to betting elements using regex
   */
  static addTrackingAttributes(html: string, platformName: string): string {
    let tracked = html;
    const timestamp = Date.now().toString();

    // Add tracking attributes to elements with data-event-id
    tracked = tracked.replace(
      /(<[^>]*data-event-id[^>]*)(>)/gi,
      `$1 data-tracking-platform="${platformName}" data-tracking-timestamp="${timestamp}"$2`
    );

    // Add tracking attributes to bet links
    tracked = tracked.replace(
      /(<a[^>]*href\s*=\s*["'][^"']*bet[^"']*["'][^>]*)(>)/gi,
      `$1 data-tracking-type="bet-link" data-tracking-platform="${platformName}"$2`
    );

    return tracked;
  }

  /**
   * Extract form data from betting platform forms using regex
   */
  static extractFormData(html: string): any[] {
    const forms: any[] = [];

    // Match form tags
    const formRegex = /<form([^>]*)>(.*?)<\/form>/gi;
    let formMatch;

    while ((formMatch = formRegex.exec(html)) !== null) {
      const [, formAttrs, formContent] = formMatch;
      const formData: any = {
        action: this.extractAttribute(formAttrs, 'action'),
        method: this.extractAttribute(formAttrs, 'method') || 'GET',
        inputs: []
      };

      // Extract inputs, selects, and textareas
      const inputRegex = /<(input|select|textarea)([^>]*)\/?>/gi;
      let inputMatch;

      while ((inputMatch = inputRegex.exec(formContent)) !== null) {
        const [, tagName, inputAttrs] = inputMatch;
        const inputData = {
          name: this.extractAttribute(inputAttrs, 'name'),
          type: this.extractAttribute(inputAttrs, 'type') || tagName,
          value: this.extractAttribute(inputAttrs, 'value') || '',
          required: inputAttrs.includes('required'),
          placeholder: this.extractAttribute(inputAttrs, 'placeholder')
        };

        formData.inputs.push(inputData);
      }

      forms.push(formData);
    }

    return forms;
  }

  /**
   * Helper method to extract attribute values from HTML attributes string
   */
  private static extractAttribute(attributes: string, attrName: string): string | null {
    const regex = new RegExp(`${attrName}\\s*=\\s*["']([^"']*)["']`, 'i');
    const match = attributes.match(regex);
    return match ? match[1] : null;
  }
}
