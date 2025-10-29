#!/usr/bin/env bun

/**
 * Bun Error Handling Demo
 * Demonstrates Bun 1.3's enhanced error handling capabilities
 */

// Simulate different types of errors
async function demonstrateErrors() {
  console.log("🚨 Bun Error Handling Demonstration\n");

  // 1. Basic error with development mode
  console.log("1️⃣ Basic Error with Development Mode");
  console.log("-----------------------------------");

  const server1 = Bun.serve({
    port: 0, // Auto-assign port
    development: true,

    fetch(req) {
      // Deliberately throw an error
      throw new Error('This is a deliberate error to show Bun\'s error handling');
    },

    // Custom error handler
    error(error) {
      console.log("📄 Custom error handler called");
      console.log("Error message:", error.message);
      console.log("Error stack preview:", error.stack?.split('\n')[1]);

      return new Response(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Custom Error Page</title>
          <style>
            body { font-family: system-ui; padding: 2rem; background: #f8f9fa; }
            .error-box { background: white; border: 2px solid #dc3545; border-radius: 8px; padding: 1.5rem; max-width: 600px; margin: 0 auto; }
            .error-title { color: #dc3545; margin: 0 0 1rem 0; }
            .error-details { background: #f8f9fa; padding: 1rem; border-radius: 4px; font-family: monospace; font-size: 0.9em; }
          </style>
        </head>
        <body>
          <div class="error-box">
            <h1 class="error-title">🚨 Custom Error Handler</h1>
            <p><strong>Error:</strong> ${error.message}</p>
            <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
            <details>
              <summary>🔍 Stack Trace</summary>
              <pre class="error-details">${error.stack}</pre>
            </details>
          </div>
        </body>
        </html>
      `, {
        status: 500,
        headers: { 'Content-Type': 'text/html' }
      });
    }
  });

  // Test the error handling
  try {
    const response = await fetch(`http://localhost:${server1.port}/`);
    console.log("Response status:", response.status);
    const text = await response.text();
    console.log("Response contains custom error page:", text.includes("Custom Error Handler"));
  } catch (error) {
    console.log("Fetch error:", error.message);
  }

  server1.stop();

  // 2. Production mode error handling
  console.log("\n2️⃣ Production Mode Error Handling");
  console.log("--------------------------------");

  const server2 = Bun.serve({
    port: 0,
    development: false, // Production mode

    fetch(req) {
      throw new Error('Production error - should return JSON');
    },

    error(error) {
      // Production error handler returns JSON
      return Response.json({
        error: {
          message: error.message,
          type: 'ServerError',
          timestamp: new Date().toISOString(),
          path: 'demo'
        },
        status: 500
      }, { status: 500 });
    }
  });

  try {
    const response = await fetch(`http://localhost:${server2.port}/`);
    console.log("Response status:", response.status);
    const json = await response.json();
    console.log("JSON error response:", JSON.stringify(json, null, 2));
  } catch (error) {
    console.log("Fetch error:", error.message);
  }

  server2.stop();

  // 3. Network error simulation
  console.log("\n3️⃣ Network Error Simulation");
  console.log("--------------------------");

  try {
    // This will fail with network error
    await fetch('http://nonexistent-domain-that-does-not-exist.invalid');
  } catch (error: any) {
    console.log("Network error caught:");
    console.log("- Message:", error.message);
    console.log("- Name:", error.name);
    console.log("- Is AbortError:", error.name === 'AbortError');
  }

  // 4. Timeout error demonstration
  console.log("\n4️⃣ Timeout Error with AbortController");
  console.log("------------------------------------");

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 100);

    const response = await fetch('https://httpbin.org/delay/1', {
      signal: controller.signal
    });

    clearTimeout(timeoutId);
  } catch (error: any) {
    console.log("Timeout error caught:");
    console.log("- Message:", error.message);
    console.log("- Name:", error.name);
    console.log("- Is AbortError:", error.name === 'AbortError');
  }

  console.log("\n🎉 Error handling demonstration complete!");
  console.log("\n💡 Key takeaways:");
  console.log("- development: true → Built-in error pages with stack traces");
  console.log("- error() callback → Custom error responses");
  console.log("- Production mode → Clean JSON error responses");
  console.log("- AbortController → Timeout handling for network operations");
}

// Run the demonstration
demonstrateErrors().catch(console.error);
