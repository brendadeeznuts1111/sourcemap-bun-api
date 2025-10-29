// Database types for sports
export interface SportRecord {
  id: number;
  name: string;
  category?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface SportQueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: SportFilter;
}

export interface SportFilter {
  category?: string;
  is_active?: boolean;
  name?: string;
}

// API types for sports
export interface SportResponse {
  id: number;
  name: string;
  category?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateSportRequest {
  id: number;
  name: string;
  category?: string;
}

export interface UpdateSportRequest {
  name?: string;
  category?: string;
  is_active?: boolean;
}

export interface SportsListResponse {
  items: SportResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Sports categories for grouping
export type SportCategory =
  | 'american'
  | 'international'
  | 'combat'
  | 'racing'
  | 'winter'
  | 'water'
  | 'racquet'
  | 'team'
  | 'individual'
  | 'futures'
  | 'entertainment'
  | 'other';

// Sport mapping for categorization
export const SPORT_CATEGORIES: Record<number, SportCategory> = {
  1: 'american',    // Baseball
  2: 'american',    // Basketball
  3: 'american',    // Football
  4: 'american',    // Hockey
  5: 'international', // Soccer
  6: 'combat',      // Fighting
  7: 'individual',  // Golf
  8: 'racquet',     // Tennis
  9: 'racing',      // Motor Racing
  10: 'racing',     // Horse Racing
  11: 'international', // Olympics
  13: 'combat',     // Boxing
  27: 'combat',     // MMA
  33: 'futures',    // Football Futures
  36: 'futures',    // Basketball Futures
  37: 'futures',    // Baseball Futures
  39: 'entertainment', // Entertainment
  55: 'futures',    // Soccer Futures
  63: 'futures',    // Tennis Futures
  86: 'team',       // Handball
  87: 'international', // Cricket
  88: 'team',       // Volleyball
  89: 'team',       // Futsal
  90: 'international', // Bandy
  92: 'international', // Rugby
  93: 'racquet',    // Table Tennis
  94: 'international', // Australian Rules
  95: 'racquet',    // Badminton
  98: 'individual', // Snooker
  102: 'american',  // College Basketball
  103: 'international', // Rugby Union Dummy
  104: 'international', // Rugby League Dummy
  105: 'entertainment', // Politics
  110: 'water',     // Beach Volleyball
  113: 'water',     // Water Polo
  114: 'entertainment', // E-Sports
  118: 'individual', // Darts
  119: 'international', // Liga MX
  120: 'team',      // Field Hockey
  121: 'international', // LFA
  122: 'team',      // Lacrosse
  124: 'individual', // Cycling
  172: 'winter',    // Curling
  190: 'american',  // Softball
  218: 'racquet'    // Padel
};

