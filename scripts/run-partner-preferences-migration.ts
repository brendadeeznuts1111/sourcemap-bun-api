#!/usr/bin/env tsx

import 'dotenv/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from '../src/database/connection';
import { logger } from '../src/api/utils/logger';

async function runPartnerPreferencesMigration(): Promise<void> {
  try {
    logger.info('Starting partner preferences migration...');

    // Connect to database
    await db.connect();
    logger.info('Database connected successfully');

    // Run the partner preferences table migration
    const migrationPath = join(__dirname, '../src/database/migrations/004_create_partner_preferences_tables.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    logger.info('Running partner preferences table migration...');
    await db.query(migrationSQL);
    logger.info('Partner preferences table migration completed successfully');

    logger.info('Partner preferences migration and seeding completed successfully');

  } catch (error: any) {
    logger.error('Partner preferences migration failed', {
      error: error.message || error,
      code: error.code,
      stack: error.stack
    });
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run migration if this script is executed directly
if (require.main === module) {
  runPartnerPreferencesMigration()
    .then(() => {
      logger.info('Partner preferences migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Partner preferences migration script failed', { error });
      process.exit(1);
    });
}

export { runPartnerPreferencesMigration };

