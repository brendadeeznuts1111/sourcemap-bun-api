#!/usr/bin/env tsx

import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Setup script for Unified Betting Platform Database
 * Creates all tables and initial data from the single SQL schema
 */

async function setupUnifiedDatabase() {
  console.log('🗄️  Setting up Unified Betting Platform Database...\n');

  const schemaPath = join(process.cwd(), 'src/bun/unified/schema.sql');

  try {
    // Check if schema file exists
    const schemaSQL = readFileSync(schemaPath, 'utf-8');
    console.log('📄 Loaded unified schema file');

    // Database connection string
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      console.error('❌ DATABASE_URL environment variable not set');
      console.log('💡 Set it like: export DATABASE_URL=postgres://user:pass@localhost:5432/betting');
      process.exit(1);
    }

    console.log('🔗 Connecting to database...');

    // Use psql to execute the schema
    const psqlCommand = `psql "${databaseUrl}" -f ${schemaPath}`;

    console.log('⚙️  Executing schema...');
    execSync(psqlCommand, {
      stdio: 'inherit',
      cwd: process.cwd()
    });

    console.log('✅ Database setup complete!');

    // Verify setup by running a simple query
    console.log('\n🔍 Verifying setup...');
    const verifyCommand = `psql "${databaseUrl}" -c "SELECT COUNT(*) as tables_created FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';"`;

    const result = execSync(verifyCommand, {
      encoding: 'utf-8',
      cwd: process.cwd()
    });

    console.log('📊 Database verification:');
    console.log(result);

    // Show created tables
    const tablesCommand = `psql "${databaseUrl}" -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"`;

    console.log('\n📋 Created tables:');
    const tablesResult = execSync(tablesCommand, {
      encoding: 'utf-8',
      cwd: process.cwd()
    });
    console.log(tablesResult);

  } catch (error: any) {
    console.error('❌ Database setup failed:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('1. Make sure PostgreSQL is running');
    console.log('2. Check DATABASE_URL format');
    console.log('3. Ensure database exists and user has permissions');
    process.exit(1);
  }
}

// Display schema summary
function displaySchemaSummary() {
  console.log('📋 Unified Schema Summary:');
  console.log('========================');
  console.log('🏗️  Core Tables:');
  console.log('  • users - User accounts and authentication');
  console.log('  • events - Sports events and matches');
  console.log('  • bets - User betting transactions');
  console.log('  • sports - Available sports categories');
  console.log('');
  console.log('🔧 Management Tables:');
  console.log('  • agents - Affiliate/partner accounts');
  console.log('  • agent_users - Agent-user relationships');
  console.log('  • leagues - Competition groupings');
  console.log('  • markets - Betting markets per event');
  console.log('  • odds - Current odds for markets');
  console.log('');
  console.log('📊 Analytics Tables:');
  console.log('  • audit - Complete audit trail');
  console.log('  • notifications - User notifications');
  console.log('  • sessions - User sessions');
  console.log('  • api_keys - API access keys');
  console.log('');
}

setupUnifiedDatabase().then(() => {
  displaySchemaSummary();
  console.log('🎉 Unified database is ready!');
  console.log('🚀 Start the server with: bun run src/bun/server.ts');
}).catch(console.error);

