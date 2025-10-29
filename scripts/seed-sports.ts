#!/usr/bin/env tsx

import 'dotenv/config';
import { SportsService } from '../src/api/services/sports-service';
import { CreateSportRequest } from '../src/database/types/sports-types';
import { logger } from '../src/api/utils/logger';

// Sports data extracted from the provided HTML dropdown
const SPORTS_DATA: CreateSportRequest[] = [
  { id: 1, name: 'Baseball' },
  { id: 2, name: 'Basketball' },
  { id: 3, name: 'Football' },
  { id: 4, name: 'Hockey' },
  { id: 5, name: 'Soccer' },
  { id: 6, name: 'Fighting' },
  { id: 7, name: 'Golf' },
  { id: 8, name: 'Tennis' },
  { id: 9, name: 'Motor Racing' },
  { id: 10, name: 'Horse Racing' },
  { id: 11, name: 'Olympics' },
  { id: 13, name: 'Boxing' },
  { id: 27, name: 'MMA' },
  { id: 33, name: 'Football Futures' },
  { id: 36, name: 'Basketball Futures' },
  { id: 37, name: 'Baseball Futures' },
  { id: 39, name: 'Entertainment' },
  { id: 55, name: 'Soccer Futures' },
  { id: 63, name: 'Tennis Futures' },
  { id: 86, name: 'Handball' },
  { id: 87, name: 'Cricket' },
  { id: 88, name: 'Volleyball' },
  { id: 89, name: 'Futsal' },
  { id: 90, name: 'Bandy' },
  { id: 92, name: 'Rugby' },
  { id: 93, name: 'Table Tennis' },
  { id: 94, name: 'Australian Rules' },
  { id: 95, name: 'Badminton' },
  { id: 98, name: 'Snooker' },
  { id: 102, name: 'College Basketball' },
  { id: 103, name: 'Rugby Union Dummy' },
  { id: 104, name: 'Rugby League Dummy' },
  { id: 105, name: 'Politics' },
  { id: 110, name: 'Beach Volleyball' },
  { id: 113, name: 'Water Polo' },
  { id: 114, name: 'E-Sports' },
  { id: 118, name: 'Darts' },
  { id: 119, name: 'Liga MX' },
  { id: 120, name: 'Field Hockey' },
  { id: 121, name: 'LFA' },
  { id: 122, name: 'Lacrosse' },
  { id: 124, name: 'Cycling' },
  { id: 172, name: 'Curling' },
  { id: 190, name: 'Softball' },
  { id: 218, name: 'Padel' }
];

async function seedSports(): Promise<void> {
  const sportsService = new SportsService();

  try {
    logger.info('Starting sports seeding process...');

    const result = await sportsService.bulkUpsertSports(SPORTS_DATA);

    logger.info('Sports seeding completed successfully', result);

    // Get statistics
    const stats = await sportsService.getSportsStatistics();
    logger.info('Final sports statistics', stats);

  } catch (error) {
    logger.error('Sports seeding failed', { error });
    process.exit(1);
  }
}

// Run the seed if this script is executed directly
if (require.main === module) {
  seedSports()
    .then(() => {
      logger.info('Sports seeding script completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Sports seeding script failed', { error });
      process.exit(1);
    });
}

export { seedSports, SPORTS_DATA };

