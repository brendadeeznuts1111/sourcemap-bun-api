import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from '../src/database/connection';
import { logger } from '../src/api/utils/logger';

async function seedBets(): Promise<void> {
  try {
    logger.info('Starting bets seeding...');

    // Connect to database
    await db.connect();
    logger.info('Database connected successfully');

    // Read and execute the bets seed
    const seedPath = join(__dirname, '../src/database/seeds/bets-seed.sql');
    const seedSQL = readFileSync(seedPath, 'utf-8');

    logger.info('Running bets seed...');
    await db.query(seedSQL);
    logger.info('Bets seed completed successfully');

    logger.info('All bets seeding completed successfully');

  } catch (error: any) {
    logger.error('Bets seeding failed', {
      error: error.message || error,
      code: error.code,
      stack: error.stack
    });
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run seeding if this script is executed directly
if (require.main === module) {
  seedBets();
}

export { seedBets };

