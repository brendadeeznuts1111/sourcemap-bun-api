#!/usr/bin/env tsx

import { validateRewriterConfig } from '../src/bun/unified/rewriter';
import YAML from 'bun:yaml';
import { existsSync } from 'fs';
import { join } from 'path';

/**
 * Comprehensive test suite for Unified Betting Platform
 * Validates all components: YAML config, HTML rewriter, API structure, schema
 */

async function testUnifiedPlatform() {
  console.log('🧪 Testing Unified Betting Platform...\n');

  let testsPassed = 0;
  let totalTests = 0;

  function test(name: string, condition: boolean, details?: string) {
    totalTests++;
    const status = condition ? '✅' : '❌';
    console.log(`${status} ${name}`);
    if (details && !condition) {
      console.log(`   ${details}`);
    }
    if (condition) testsPassed++;
  }

  // Test 1: YAML Configuration
  console.log('1. 📄 YAML Configuration Tests:');
  try {
    const configPath = join(process.cwd(), 'src/bun/unified/bun.yaml');
    test('YAML file exists', existsSync(configPath));

    if (existsSync(configPath)) {
      const config = YAML.parse(await Bun.file(configPath).text());
      test('Has site configuration', !!config.site);
      test('Has database config', !!config.db);
      test('Has routes array', Array.isArray(config.routes));
      test('Has rewriters object', typeof config.rewriters === 'object');
      test('Routes have required fields', config.routes.every((r: any) => {
        const hasPath = !!r.path;
        const hasApi = !!r.api;
        const isApiRoute = r.path?.startsWith('/api/') || r.path === '/live/data';
        const isProxyRoute = r.api?.startsWith('/api/v1/') && !r.html; // API proxy routes
        const hasHtmlRewriter = isApiRoute || isProxyRoute || (r.html && r.rewriter);

        if (!hasPath || !hasApi || !hasHtmlRewriter) {
          console.log('❌ Route validation failed:', r);
          return false;
        }
        return true;
      }));
    }
  } catch (error) {
    test('YAML parsing works', false, error.message);
  }
  console.log();

  // Test 2: Rewriter Configuration
  console.log('2. 🔄 HTMLRewriter Tests:');
  try {
    const config = YAML.parse(await Bun.file('src/bun/unified/bun.yaml').text());
    const isValid = validateRewriterConfig(config.rewriters);
    test('Rewriter config is valid', isValid);

    // Test specific rewriter rules
    const globalRules = config.rewriters.global;
    test('Global rewriter has rules', globalRules && globalRules.length > 0);
    test('Has gsDefine removal rule', globalRules.some((r: any) =>
      r.selector?.includes('gsDefine') && r.action === 'remove'
    ));
    test('Has ESM bundle injection', globalRules.some((r: any) =>
      r.action === 'append' && r.html?.includes('type="module"')
    ));
  } catch (error) {
    test('Rewriter validation works', false, error.message);
  }
  console.log();

  // Test 3: SQL Schema
  console.log('3. 🗄️  SQL Schema Tests:');
  try {
    const schemaPath = join(process.cwd(), 'src/bun/unified/schema.sql');
    test('Schema file exists', existsSync(schemaPath));

    if (existsSync(schemaPath)) {
      const schema = await Bun.file(schemaPath).text();
      // More flexible matching for CREATE TABLE statements
      test('Contains users table', /CREATE TABLE.*users/i.test(schema));
      test('Contains events table', /CREATE TABLE.*events/i.test(schema));
      test('Contains bets table', /CREATE TABLE.*bets/i.test(schema));
      test('Contains agents table', /CREATE TABLE.*agents/i.test(schema));
      test('Contains audit table', /CREATE TABLE.*audit/i.test(schema));
      test('Has UUID extension', schema.includes('uuid-ossp'));
      test('Has indexes', /CREATE INDEX/i.test(schema));
      test('Has triggers', /CREATE TRIGGER/i.test(schema));
    }
  } catch (error) {
    test('Schema validation works', false, error.message);
  }
  console.log();

  // Test 4: API Structure
  console.log('4. 🌐 API Structure Tests:');
  try {
    const apiPath = join(process.cwd(), 'src/bun/unified/api.ts');
    test('API file exists', existsSync(apiPath));

    if (existsSync(apiPath)) {
      const apiCode = await Bun.file(apiPath).text();
      test('Has UnifiedAPI class', apiCode.includes('class UnifiedAPI'));
      test('Has route matching', apiCode.includes('matchRoute'));
      test('Has auth checking', apiCode.includes('authenticateRequest'));
      test('Has RBAC checks', apiCode.includes('isPublicRoute'));
      test('Supports WebSocket', apiCode.includes('live-bets'));
    }
  } catch (error) {
    test('API structure validation works', false, error.message);
  }
  console.log();

  // Test 5: Auth System
  console.log('5. 🔐 Authentication Tests:');
  try {
    const authPath = join(process.cwd(), 'src/bun/unified/auth.ts');
    test('Auth file exists', existsSync(authPath));

    if (existsSync(authPath)) {
      const authCode = await Bun.file(authPath).text();
      test('Has JWT functions', authCode.includes('jwtSign') && authCode.includes('jwtVerify'));
      test('Has RBAC utilities', authCode.includes('hasPermission'));
      test('Has role checking', authCode.includes('hasRole'));
      test('Has User interface', authCode.includes('interface User'));
    }
  } catch (error) {
    test('Auth validation works', false, error.message);
  }
  console.log();

  // Test 6: HTML Templates
  console.log('6. 🎨 HTML Template Tests:');
  const templates = ['dashboard.html', 'login.html'];
  for (const template of templates) {
    const templatePath = join(process.cwd(), 'src/bun/static', template);
    test(`${template} exists`, existsSync(templatePath));

    if (existsSync(templatePath)) {
      const content = await Bun.file(templatePath).text();
      test(`${template} has DOCTYPE`, content.includes('<!DOCTYPE html>'));
      test(`${template} has title`, content.includes('<title>'));

      // Different templates have different requirements
      if (template.includes('manager-tools')) {
        test(`${template} has unified component container`, content.includes('id="') && content.includes('container'));
      } else if (template === 'login.html') {
        test(`${template} has login form`, content.includes('<form') && content.includes('type="email"'));
      } else {
        test(`${template} has valid HTML structure`, content.includes('<body>'));
      }
    }
  }
  console.log();

  // Test 7: Build Scripts
  console.log('7. 🏗️  Build System Tests:');
  const buildScripts = [
    'scripts/build-unified-bundle.ts',
    'scripts/setup-unified-database.ts'
  ];

  for (const script of buildScripts) {
    test(`${script} exists`, existsSync(join(process.cwd(), script)));
  }

  // Check if dist directory exists (from previous builds)
  test('dist directory exists', existsSync(join(process.cwd(), 'dist')));
  console.log();

  // Test 8: Server Entry Point
  console.log('8. 🚀 Server Entry Point Tests:');
  try {
    const serverPath = join(process.cwd(), 'src/bun/server.ts');
    test('Server file exists', existsSync(serverPath));

    if (existsSync(serverPath)) {
      const serverCode = await Bun.file(serverPath).text();
      test('Loads YAML config', serverCode.includes('YAML.parse'));
      test('Has HTMLRewriter integration', serverCode.includes('createUnifiedRewriter'));
      test('Has API integration', serverCode.includes('unifiedAPI'));
      test('Supports WebSocket', serverCode.includes('websocket'));
      test('Has CSP headers', serverCode.includes('content-security-policy'));
    }
  } catch (error) {
    test('Server validation works', false, error.message);
  }
  console.log();

  // Final Results
  console.log('🎯 Test Results Summary:');
  console.log('========================');
  console.log(`✅ Passed: ${testsPassed}/${totalTests} tests`);
  console.log(`❌ Failed: ${totalTests - testsPassed}/${totalTests} tests`);

  if (testsPassed === totalTests) {
    console.log('\n🎉 All tests passed! Unified platform is ready for deployment.');
    console.log('\n🚀 Quick start:');
    console.log('1. bun run scripts/setup-unified-database.ts');
    console.log('2. bun run scripts/build-unified-bundle.ts');
    console.log('3. bun run src/bun/server.ts');
  } else {
    console.log(`\n⚠️  ${totalTests - testsPassed} tests failed. Please review and fix issues.`);
  }

  return testsPassed === totalTests;
}

// Run the comprehensive test suite
testUnifiedPlatform().catch(console.error);
