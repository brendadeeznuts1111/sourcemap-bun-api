#!/usr/bin/env tsx

import 'dotenv/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from '../src/database/connection';
import { logger } from '../src/api/utils/logger';

async function runBetsMigration(): Promise<void> {
  try {
    logger.info('Starting bets migration...');

    // Connect to database
    await db.connect();
    logger.info('Database connected successfully');

    // Run the bets table migration
    const betsMigrationPath = join(__dirname, '../src/database/migrations/003_create_bets_tables.sql');
    const betsMigrationSQL = readFileSync(betsMigrationPath, 'utf-8');

    logger.info('Running bets table migration...');
    await db.query(betsMigrationSQL);
    logger.info('Bets table migration completed successfully');

    // Run the bets seed
    const betsSeedPath = join(__dirname, '../src/database/seeds/bets-seed.sql');
    const betsSeedSQL = readFileSync(betsSeedPath, 'utf-8');

    logger.info('Running bets seed...');
    await db.query(betsSeedSQL);
    logger.info('Bets seed completed successfully');

    logger.info('Bets migration and seeding completed successfully');

  } catch (error: any) {
    logger.error('Bets migration failed', {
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
  runBetsMigration()
    .then(() => {
      logger.info('Bets migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Bets migration script failed', { error });
      process.exit(1);
    });
}

export { runBetsMigration };

