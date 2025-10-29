import { db } from '../connection';
import { BetRecord, BetFilters, BetQueryOptions, BetGroupRecord, BetStatistics } from '../types/bets-types';

export class BetsModel {
  static async create(betData: Omit<BetRecord, 'id' | 'created_at' | 'updated_at'>): Promise<BetRecord> {
    const query = `
      INSERT INTO bets (
        bet_group_id, player_id, agent_id, event_id, bet_id, free_bet_id,
        group_kind, group_name, state, sport_id, market, wager_amount,
        odds, potential_payout, grade_time, bet_time, time_until_score
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
      ) RETURNING *
    `;

    const values = [
      betData.bet_group_id,
      betData.player_id,
      betData.agent_id,
      betData.event_id,
      betData.bet_id,
      betData.free_bet_id,
      betData.group_kind,
      betData.group_name,
      betData.state,
      betData.sport_id,
      betData.market,
      betData.wager_amount,
      betData.odds,
      betData.potential_payout,
      betData.grade_time,
      betData.bet_time,
      betData.time_until_score
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findById(id: number): Promise<BetRecord | null> {
    const query = 'SELECT * FROM bets WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByBetId(betId: string): Promise<BetRecord | null> {
    const query = 'SELECT * FROM bets WHERE bet_id = $1';
    const result = await db.query(query, [betId]);
    return result.rows[0] || null;
  }

  static async find(options: BetQueryOptions = {}): Promise<{ bets: BetRecord[], total: number }> {
    let query = 'SELECT * FROM bets WHERE 1=1';
    const values: any[] = [];
    let paramIndex = 1;

    // Apply filters
    if (options.filters) {
      const { date_from, date_to, date_type = 'grade_time', player_id, agent_id, event_id, bet_id, bet_group_id, free_bet_id, group_kind, group_name, state, sport_id, market, min_wager, max_time_until_score } = options.filters;

      if (date_from && date_to) {
        query += ` AND ${date_type} >= $${paramIndex} AND ${date_type} <= $${paramIndex + 1}`;
        values.push(date_from, date_to);
        paramIndex += 2;
      }

      if (player_id) {
        query += ` AND player_id = $${paramIndex}`;
        values.push(player_id);
        paramIndex++;
      }

      if (agent_id) {
        query += ` AND agent_id = $${paramIndex}`;
        values.push(agent_id);
        paramIndex++;
      }

      if (event_id) {
        query += ` AND event_id = $${paramIndex}`;
        values.push(event_id);
        paramIndex++;
      }

      if (bet_id) {
        query += ` AND bet_id = $${paramIndex}`;
        values.push(bet_id);
        paramIndex++;
      }

      if (bet_group_id) {
        query += ` AND bet_group_id = $${paramIndex}`;
        values.push(bet_group_id);
        paramIndex++;
      }

      if (free_bet_id) {
        query += ` AND free_bet_id = $${paramIndex}`;
        values.push(free_bet_id);
        paramIndex++;
      }

      if (group_kind) {
        query += ` AND group_kind = $${paramIndex}`;
        values.push(group_kind);
        paramIndex++;
      }

      if (group_name) {
        query += ` AND group_name ILIKE $${paramIndex}`;
        values.push(`%${group_name}%`);
        paramIndex++;
      }

      if (state && state !== 'all') {
        query += ` AND state = $${paramIndex}`;
        values.push(state);
        paramIndex++;
      }

      if (sport_id) {
        query += ` AND sport_id = $${paramIndex}`;
        values.push(sport_id);
        paramIndex++;
      }

      if (market && market !== 'all') {
        query += ` AND market = $${paramIndex}`;
        values.push(market);
        paramIndex++;
      }

      if (min_wager && min_wager > 0) {
        query += ` AND wager_amount >= $${paramIndex}`;
        values.push(min_wager);
        paramIndex++;
      }

      if (max_time_until_score && max_time_until_score > 0) {
        query += ` AND time_until_score <= $${paramIndex}`;
        values.push(max_time_until_score);
        paramIndex++;
      }
    }

    // Get total count for pagination
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as count_query`;
    const countResult = await db.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // Apply sorting
    const sortBy = options.sortBy || 'created_at';
    const sortOrder = options.sortOrder || 'desc';
    query += ` ORDER BY ${sortBy} ${sortOrder}`;

    // Apply pagination
    if (options.page && options.limit) {
      const offset = (options.page - 1) * options.limit;
      query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(options.limit, offset);
    }

    const result = await db.query(query, values);
    return { bets: result.rows, total };
  }

  static async update(id: number, updates: Partial<BetRecord>): Promise<BetRecord | null> {
    const fields = Object.keys(updates);
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 1}`).join(', ');
    const query = `UPDATE bets SET ${setClause} WHERE id = $${fields.length + 1} RETURNING *`;

    const values = [...fields.map(field => updates[field as keyof BetRecord]), id];
    const result = await db.query(query, values);
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<boolean> {
    const query = 'DELETE FROM bets WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rowCount > 0;
  }

  static async getStatistics(filters?: BetFilters): Promise<BetStatistics> {
    let query = `
      SELECT
        COUNT(*) as total,
        COALESCE(SUM(wager_amount), 0) as total_wager,
        COALESCE(SUM(potential_payout), 0) as total_payout,
        COUNT(CASE WHEN state = 'won' THEN 1 END) as won_count,
        COUNT(CASE WHEN state = 'lost' THEN 1 END) as lost_count,
        COUNT(CASE WHEN state = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN state = 'cancelled' THEN 1 END) as cancelled_count
      FROM bets WHERE 1=1
    `;

    const values: any[] = [];
    let paramIndex = 1;

    // Apply filters if provided
    if (filters) {
      // Reuse the filter logic from find method
      const { date_from, date_to, date_type = 'grade_time', player_id, agent_id, event_id, bet_id, bet_group_id, free_bet_id, group_kind, group_name, state, sport_id, market, min_wager, max_time_until_score } = filters;

      if (date_from && date_to) {
        query += ` AND ${date_type} >= $${paramIndex} AND ${date_type} <= $${paramIndex + 1}`;
        values.push(date_from, date_to);
        paramIndex += 2;
      }

      if (player_id) {
        query += ` AND player_id = $${paramIndex}`;
        values.push(player_id);
        paramIndex++;
      }

      if (agent_id) {
        query += ` AND agent_id = $${paramIndex}`;
        values.push(agent_id);
        paramIndex++;
      }

      if (event_id) {
        query += ` AND event_id = $${paramIndex}`;
        values.push(event_id);
        paramIndex++;
      }

      if (bet_id) {
        query += ` AND bet_id = $${paramIndex}`;
        values.push(bet_id);
        paramIndex++;
      }

      if (bet_group_id) {
        query += ` AND bet_group_id = $${paramIndex}`;
        values.push(bet_group_id);
        paramIndex++;
      }

      if (free_bet_id) {
        query += ` AND free_bet_id = $${paramIndex}`;
        values.push(free_bet_id);
        paramIndex++;
      }

      if (group_kind) {
        query += ` AND group_kind = $${paramIndex}`;
        values.push(group_kind);
        paramIndex++;
      }

      if (group_name) {
        query += ` AND group_name ILIKE $${paramIndex}`;
        values.push(`%${group_name}%`);
        paramIndex++;
      }

      if (state && state !== 'all') {
        query += ` AND state = $${paramIndex}`;
        values.push(state);
        paramIndex++;
      }

      if (sport_id) {
        query += ` AND sport_id = $${paramIndex}`;
        values.push(sport_id);
        paramIndex++;
      }

      if (market && market !== 'all') {
        query += ` AND market = $${paramIndex}`;
        values.push(market);
        paramIndex++;
      }

      if (min_wager && min_wager > 0) {
        query += ` AND wager_amount >= $${paramIndex}`;
        values.push(min_wager);
        paramIndex++;
      }

      if (max_time_until_score && max_time_until_score > 0) {
        query += ` AND time_until_score <= $${paramIndex}`;
        values.push(max_time_until_score);
        paramIndex++;
      }
    }

    const result = await db.query(query, values);
    const row = result.rows[0];

    // Calculate profit/loss (simplified - won bets payout minus wagered)
    const wonBetsQuery = `
      SELECT COALESCE(SUM(potential_payout - wager_amount), 0) as profit
      FROM bets
      WHERE state = 'won'
    `;
    const profitResult = await db.query(wonBetsQuery);
    const profit = parseFloat(profitResult.rows[0].profit);

    const lostBetsQuery = `
      SELECT COALESCE(SUM(wager_amount), 0) as losses
      FROM bets
      WHERE state = 'lost'
    `;
    const lossResult = await db.query(lostBetsQuery);
    const losses = parseFloat(lossResult.rows[0].losses);

    const profitLoss = profit - losses;

    return {
      total: parseInt(row.total),
      total_wager: parseFloat(row.total_wager),
      total_payout: parseFloat(row.total_payout),
      by_state: {
        won: parseInt(row.won_count),
        lost: parseInt(row.lost_count),
        pending: parseInt(row.pending_count),
        cancelled: parseInt(row.cancelled_count)
      },
      by_sport: {}, // Would need additional query
      by_market: {}, // Would need additional query
      profit_loss: profitLoss
    };
  }
}

// Bet Groups Model
export class BetGroupsModel {
  static async create(groupData: Omit<BetGroupRecord, 'id' | 'created_at' | 'updated_at'>): Promise<BetGroupRecord> {
    const query = `
      INSERT INTO bet_groups (name, kind, player_id, total_wager, total_potential_payout, state)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `;

    const values = [
      groupData.name,
      groupData.kind,
      groupData.player_id,
      groupData.total_wager,
      groupData.total_potential_payout,
      groupData.state
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findById(id: number): Promise<BetGroupRecord | null> {
    const query = 'SELECT * FROM bet_groups WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByPlayerId(playerId: number): Promise<BetGroupRecord[]> {
    const query = 'SELECT * FROM bet_groups WHERE player_id = $1 ORDER BY created_at DESC';
    const result = await db.query(query, [playerId]);
    return result.rows;
  }

  static async update(id: number, updates: Partial<BetGroupRecord>): Promise<BetGroupRecord | null> {
    const fields = Object.keys(updates);
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 1}`).join(', ');
    const query = `UPDATE bet_groups SET ${setClause} WHERE id = $${fields.length + 1} RETURNING *`;

    const values = [...fields.map(field => updates[field as keyof BetGroupRecord]), id];
    const result = await db.query(query, values);
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<boolean> {
    const query = 'DELETE FROM bet_groups WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rowCount > 0;
  }
}

