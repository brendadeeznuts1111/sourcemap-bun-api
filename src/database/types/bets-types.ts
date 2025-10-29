export interface BetRecord {
  id: number;
  bet_group_id: number;
  player_id: number;
  agent_id?: number;
  event_id: number;
  bet_id: string;
  free_bet_id?: string;
  group_kind: string;
  group_name: string;
  state: 'pending' | 'won' | 'lost' | 'cancelled' | 'settled';
  sport_id: number;
  market: string;
  wager_amount: number;
  odds: number;
  potential_payout: number;
  grade_time: Date;
  bet_time: Date;
  time_until_score: number;
  created_at: Date;
  updated_at: Date;
}

export interface BetResponse {
  id: number;
  bet_group_id: number;
  player_id: number;
  agent_id?: number;
  event_id: number;
  bet_id: string;
  free_bet_id?: string;
  group_kind: string;
  group_name: string;
  state: string;
  sport_id: number;
  market: string;
  wager_amount: number;
  odds: number;
  potential_payout: number;
  grade_time: Date;
  bet_time: Date;
  time_until_score: number;
}

export interface BetFilters {
  date_from?: Date;
  date_to?: Date;
  date_type?: 'grade_time' | 'bet_time';
  player_id?: number;
  agent_id?: number;
  event_id?: number;
  bet_id?: string;
  bet_group_id?: number;
  free_bet_id?: string;
  group_kind?: string;
  group_name?: string;
  state?: string;
  sport_id?: number;
  market?: string;
  min_wager?: number;
  max_time_until_score?: number;
}

export interface BetQueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: BetFilters;
  groupBy?: string[];
}

export interface BetStatistics {
  total: number;
  total_wager: number;
  total_payout: number;
  by_state: { [state: string]: number };
  by_sport: { [sportId: number]: number };
  by_market: { [market: string]: number };
  profit_loss: number;
}

export interface BetGroupRecord {
  id: number;
  name: string;
  kind: string;
  player_id: number;
  total_wager: number;
  total_potential_payout: number;
  state: string;
  created_at: Date;
  updated_at: Date;
}

export interface BetGroupResponse {
  id: number;
  name: string;
  kind: string;
  player_id: number;
  total_wager: number;
  total_potential_payout: number;
  state: string;
  bet_count: number;
}

