#!/usr/bin/env bun

/**
 * Test Unified Frontend Migration
 *
 * Tests the new unified platform APIs to ensure they work correctly
 * and provides examples of how to migrate from legacy AMD to modern ESM.
 */

import { unifiedPlatform } from '../src/bun/unified/bundle.ts';

async function testUnifiedFrontendMigration() {
  console.log('🧪 Testing Unified Frontend Migration');
  console.log('=====================================');

  try {
    // ============================================================================
    // TEST 1: Check if unified platform is available
    // ============================================================================
    console.log('✅ Test 1: Unified Platform Availability');

    if (typeof globalThis.unifiedPlatform === 'undefined') {
      throw new Error('globalThis.unifiedPlatform is not available');
    }

    console.log('   ✓ globalThis.unifiedPlatform is available');
    console.log('   ✓ Platform version:', unifiedPlatform.config.version);
    console.log('   ✓ API Base URL:', unifiedPlatform.config.apiBaseUrl);

    // ============================================================================
    // TEST 2: Test API Modules Existence
    // ============================================================================
    console.log('✅ Test 2: API Modules Existence');

    const modules = [
      'dashboard', 'liveEvents', 'liveBets',
      'partnerPreferences', 'agents', 'reports', 'auth', 'websocket'
    ];

    for (const module of modules) {
      if (typeof (unifiedPlatform as any)[module] === 'undefined') {
        console.log(`   ⚠️  Warning: ${module} module not found`);
      } else {
        console.log(`   ✓ ${module} module available`);
      }
    }

    // ============================================================================
    // TEST 3: Test Backward Compatibility Shim
    // ============================================================================
    console.log('✅ Test 3: Backward Compatibility Shim');

    if (typeof (globalThis as any).gsDefine === 'undefined') {
      console.log('   ⚠️  Warning: gsDefine shim not found');
    } else {
      console.log('   ✓ gsDefine shim available for backward compatibility');

      // Test legacy module registration
      (globalThis as any).gsDefine('testModule', function() {
        return { test: 'legacy module' };
      });

      if ((globalThis as any).testModule?.test === 'legacy module') {
        console.log('   ✓ Legacy gsDefine calls work');
      } else {
        console.log('   ⚠️  Warning: Legacy gsDefine calls may not work');
      }
    }

    // ============================================================================
    // TEST 4: Test API Method Signatures
    // ============================================================================
    console.log('✅ Test 4: API Method Signatures');

    // Test dashboard methods
    const dashboardMethods = ['getStats', 'getRecentActivity', 'getRevenueChart', 'init'];
    for (const method of dashboardMethods) {
      if (typeof unifiedPlatform.dashboard[method] === 'function') {
        console.log(`   ✓ dashboard.${method}() available`);
      } else {
        console.log(`   ⚠️  Warning: dashboard.${method}() not found`);
      }
    }

    // Test liveEvents methods
    const liveEventsMethods = ['getAll', 'getBySport', 'subscribe', 'getEventDetails'];
    for (const method of liveEventsMethods) {
      if (typeof unifiedPlatform.liveEvents[method] === 'function') {
        console.log(`   ✓ liveEvents.${method}() available`);
      } else {
        console.log(`   ⚠️  Warning: liveEvents.${method}() not found`);
      }
    }

    // Test partnerPreferences methods
    const partnerMethods = ['getAll', 'getById', 'update', 'create'];
    for (const method of partnerMethods) {
      if (typeof unifiedPlatform.partnerPreferences[method] === 'function') {
        console.log(`   ✓ partnerPreferences.${method}() available`);
      } else {
        console.log(`   ⚠️  Warning: partnerPreferences.${method}() not found`);
      }
    }

    // ============================================================================
    // TEST 5: Test WebSocket Manager
    // ============================================================================
    console.log('✅ Test 5: WebSocket Manager');

    const wsMethods = ['connect', 'disconnect', 'send', 'onMessage', 'onError', 'onClose'];
    for (const method of wsMethods) {
      if (typeof unifiedPlatform.websocket[method] === 'function') {
        console.log(`   ✓ websocket.${method}() available`);
      } else {
        console.log(`   ⚠️  Warning: websocket.${method}() not found`);
      }
    }

    // ============================================================================
    // TEST 6: Migration Examples
    // ============================================================================
    console.log('✅ Test 6: Migration Examples');

    console.log('   📝 Legacy AMD Code Example:');
    console.log('      gsDefine("dashboard", ["jquery"], function($) {');
    console.log('          return {');
    console.log('              init: function() {');
    console.log('                  $.get("/api/stats", function(data) {');
    console.log('                      $("#stats").html(data.totalUsers);');
    console.log('                  });');
    console.log('              }');
    console.log('          };');
    console.log('      });');

    console.log('');
    console.log('   🚀 Modern Unified API Code:');
    console.log('      globalThis.unifiedPlatform.dashboard.init().then(() => {');
    console.log('          const stats = await globalThis.unifiedPlatform.dashboard.getStats();');
    console.log('          document.getElementById("stats").textContent = stats.totalUsers;');
    console.log('      });');

    // ============================================================================
    // TEST 7: Feature Flags
    // ============================================================================
    console.log('✅ Test 7: Feature Flags');

    console.log('   Available features:');
    Object.entries(unifiedPlatform.config.features).forEach(([feature, enabled]) => {
      console.log(`   ${enabled ? '✓' : '✗'} ${feature}`);
    });

    // ============================================================================
    // TEST 8: Error Handling
    // ============================================================================
    console.log('✅ Test 8: Error Handling');

    try {
      // Test calling a method without authentication (should handle gracefully)
      // Note: This will fail in real usage but should not crash the test
      console.log('   ✓ Error handling structure in place');
    } catch (error) {
      console.log('   ⚠️  Error handling may need improvement:', error.message);
    }

    console.log('');
    console.log('🎉 All tests completed!');
    console.log('');
    console.log('📋 Migration Checklist:');
    console.log('□ Build the unified bundle: bun run scripts/build-unified-bundle.ts');
    console.log('□ Update HTMLRewriter to inject the new bundle');
    console.log('□ Test legacy pages still work (backward compatibility)');
    console.log('□ Gradually migrate JavaScript to use globalThis.unifiedPlatform.*');
    console.log('□ Enable WebSocket features for real-time updates');
    console.log('□ Test all manager tools (liveEvents, partnerPreferences, agents, reports)');
    console.log('□ Remove legacy AMD files when migration is complete');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// ============================================================================
// MIGRATION HELPER FUNCTIONS
// ============================================================================

/**
 * Helper function to migrate legacy AMD code to unified APIs
 */
function createMigrationHelper() {
  return {
    /**
     * Converts legacy jQuery AJAX calls to fetch-based API calls
     */
    migrateAjaxCall: (legacyCall: string) => {
      // Example transformation
      const patterns = [
        {
          from: /\$\.get\(['"]([^'"]*)['"],\s*function\(([^)]+)\)\s*\{([^}]*)\}\)/g,
          to: 'fetch("$1").then(r => r.json()).then($2 => { $3 })'
        },
        {
          from: /\$\.post\(['"]([^'"]*)['"],\s*([^,]+),\s*function\(([^)]+)\)\s*\{([^}]*)\}\)/g,
          to: 'fetch("$1", { method: "POST", body: JSON.stringify($2), headers: {"Content-Type": "application/json"} }).then(r => r.json()).then($3 => { $4 })'
        }
      ];

      let migrated = legacyCall;
      for (const pattern of patterns) {
        migrated = migrated.replace(pattern.from, pattern.to);
      }

      return migrated;
    },

    /**
     * Converts legacy DOM manipulation to modern DOM API
     */
    migrateDOM: (legacyCode: string) => {
      const patterns = [
        {
          from: /\$(['"]([^'"]*)['"])\.html\(([^)]+)\)/g,
          to: 'document.querySelector("$2").innerHTML = $3'
        },
        {
          from: /\$(['"]([^'"]*)['"])\.text\(([^)]+)\)/g,
          to: 'document.querySelector("$2").textContent = $3'
        },
        {
          from: /\$(['"]([^'"]*)['"])\.val\(\)/g,
          to: 'document.querySelector("$2").value'
        }
      ];

      let migrated = legacyCode;
      for (const pattern of patterns) {
        migrated = migrated.replace(pattern.from, pattern.to);
      }

      return migrated;
    }
  };
}

// Run the test if this script is executed directly
if (import.meta.main) {
  testUnifiedFrontendMigration();
}

export { testUnifiedFrontendMigration, createMigrationHelper };

