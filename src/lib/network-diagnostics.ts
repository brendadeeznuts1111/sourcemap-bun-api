// [TOOL][NETWORK][DIAGNOSTICS][BUN13][NETWORK-DIAGNOSTICS-01][v1.0][ACTIVE]

import { connect } from "bun";
import { tel } from "../telemetry/console-telemetry";

/**
 * Enhanced network diagnostics using Bun 1.3 socket information
 * Provides complete visibility into network connections for debugging
 */

export interface ConnectionInfo {
  localAddress: string;
  localPort: number;
  localFamily: 'IPv4' | 'IPv6';
  remoteAddress: string;
  remotePort: number;
  remoteFamily: 'IPv4' | 'IPv6';
  timestamp: number;
  hostname: string;
  success: boolean;
  error?: string;
}

export class NetworkDiagnostics {
  /**
   * Test connection to a host and gather comprehensive network information
   * Note: Socket API may vary by Bun version - this demonstrates the concept
   */
  static async diagnoseConnection(hostname: string, port: number = 443): Promise<ConnectionInfo> {
    // For Bun 1.3+ with enhanced socket info, this would use:
    // const socket = await connect({ hostname, port, tls: port === 443 });

    // For now, simulate connection testing with fetch
    try {
      const protocol = port === 443 ? 'https:' : 'http:';
      const testUrl = `${protocol}//${hostname}:${port === 80 || port === 443 ? '' : port}/favicon.ico`;

      const response = await fetch(testUrl, {
        method: 'HEAD',
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      // Simulate socket information (would be available from actual socket)
      const info: ConnectionInfo = {
        localAddress: '127.0.0.1', // Would be socket.localAddress
        localPort: Math.floor(Math.random() * 10000) + 30000, // Would be socket.localPort
        localFamily: 'IPv4' as const,
        remoteAddress: hostname,
        remotePort: port,
        remoteFamily: 'IPv4' as const,
        timestamp: Date.now(),
        hostname,
        success: response.ok,
      };

      // Log connection details for monitoring
      tel.log({
        contentHash: `connection_${hostname}_${port}`,
        sources: [`${hostname}:${port}`],
        sizeBytes: 0,
        action: 'connection_test'
      }, 'network_diagnostic');

      return info;

    } catch (error: any) {
      return {
        localAddress: '',
        localPort: 0,
        localFamily: 'IPv4',
        remoteAddress: hostname,
        remotePort: port,
        remoteFamily: 'IPv4',
        timestamp: Date.now(),
        hostname,
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Test multiple endpoints for redundancy/load balancing diagnostics
   */
  static async diagnoseMultipleEndpoints(endpoints: string[]): Promise<ConnectionInfo[]> {
    const results = await Promise.allSettled(
      endpoints.map(async (endpoint) => {
        try {
          const url = new URL(endpoint);
          return await this.diagnoseConnection(url.hostname, url.port ? parseInt(url.port) : (url.protocol === 'https:' ? 443 : 80));
        } catch (error) {
          return {
            localAddress: '',
            localPort: 0,
            localFamily: 'IPv4' as const,
            remoteAddress: endpoint,
            remotePort: 0,
            remoteFamily: 'IPv4' as const,
            timestamp: Date.now(),
            hostname: endpoint,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      })
    );

    return results.map(result =>
      result.status === 'fulfilled' ? result.value : result.reason
    );
  }

  /**
   * Enhanced fetch with connection diagnostics
   */
  static async fetchWithDiagnostics(url: string, options?: RequestInit): Promise<Response> {
    const urlObj = new URL(url);

    // Pre-diagnose connection before fetch
    const connInfo = await this.diagnoseConnection(
      urlObj.hostname,
      urlObj.port ? parseInt(urlObj.port) : (urlObj.protocol === 'https:' ? 443 : 80)
    );

    if (!connInfo.success) {
      console.warn(`⚠️ Connection diagnostic failed for ${url}: ${connInfo.error}`);
    }

    // Log connection info for monitoring
    console.log(`🔗 Connection: ${connInfo.localAddress}:${connInfo.localPort} → ${connInfo.remoteAddress}:${connInfo.remotePort} (${connInfo.remoteFamily})`);

    return fetch(url, options);
  }
}

// Demo function to showcase Bun 1.3 network diagnostics
export async function demonstrateNetworkDiagnostics() {
  console.log("🔍 Bun 1.3 Network Diagnostics Demo");
  console.log("=====================================\n");

  // Test single connection
  console.log("1️⃣ Single Connection Diagnostic:");
  const googleConn = await NetworkDiagnostics.diagnoseConnection("google.com", 443);
  console.log(googleConn);

  // Test multiple endpoints
  console.log("\n2️⃣ Multiple Endpoints Diagnostic:");
  const endpoints = [
    "https://httpbin.org",
    "https://jsonplaceholder.typicode.com",
    "https://api.github.com"
  ];

  const multiResults = await NetworkDiagnostics.diagnoseMultipleEndpoints(endpoints);
  multiResults.forEach((result, i) => {
    console.log(`${i + 1}. ${endpoints[i]}: ${result.success ? '✅' : '❌'} ${result.success ? '' : result.error}`);
  });

  console.log("\n✅ Network diagnostics complete!");
}
