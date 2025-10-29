#!/usr/bin/env tsx

import 'dotenv/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from '../src/database/connection';
import { logger } from '../src/api/utils/logger';

async function runMigrations(): Promise<void> {
  try {
    logger.info('Starting database migrations...');

    // Connect to database
    await db.connect();
    logger.info('Database connected successfully');

    // Run the sports table migration
    const migrationPath = join(__dirname, '../src/database/migrations/002_create_sports_table.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    logger.info('Running sports table migration...');
    await db.query(migrationSQL);
    logger.info('Sports table migration completed successfully');

    // Run the sports seed
    const seedPath = join(__dirname, '../src/database/seeds/sports-seed.sql');
    const seedSQL = readFileSync(seedPath, 'utf-8');

    logger.info('Running sports seed...');
    await db.query(seedSQL);
    logger.info('Sports seed completed successfully');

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

    logger.info('All migrations completed successfully');

  } catch (error: any) {
    logger.error('Migration failed', {
      error: error.message || error,
      code: error.code,
      stack: error.stack
    });
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run migrations if this script is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      logger.info('Migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Migration script failed', { error });
      process.exit(1);
    });
}

export { runMigrations };
