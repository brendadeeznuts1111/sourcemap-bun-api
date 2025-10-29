import { BetsModel, BetGroupsModel } from '../../database/models/bets-model';
import { BetRecord, BetResponse, BetFilters, BetQueryOptions, BetStatistics, BetGroupRecord, BetGroupResponse } from '../../database/types/bets-types';
import { SportsService } from './sports-service';

export class BetsService {
  private sportsService: SportsService;

  constructor() {
    this.sportsService = new SportsService();
  }

  async createBet(betData: Omit<BetRecord, 'id' | 'created_at' | 'updated_at'>): Promise<BetResponse> {
    // Validate sport exists and is active
    const sport = await this.sportsService.getSportById(betData.sport_id);
    if (!sport || !sport.is_active) {
      throw new Error(`Invalid or inactive sport ID: ${betData.sport_id}`);
    }

    // Calculate potential payout if not provided
    if (!betData.potential_payout) {
      betData.potential_payout = betData.wager_amount * betData.odds;
    }

    const bet = await BetsModel.create(betData);
    return this.mapBetToResponse(bet);
  }

  async getBetById(id: number): Promise<BetResponse | null> {
    const bet = await BetsModel.findById(id);
    return bet ? this.mapBetToResponse(bet) : null;
  }

  async getBetByBetId(betId: string): Promise<BetResponse | null> {
    const bet = await BetsModel.findByBetId(betId);
    return bet ? this.mapBetToResponse(bet) : null;
  }

  async getBets(options: BetQueryOptions = {}): Promise<{ bets: BetResponse[], total: number, page?: number, limit?: number }> {
    const { bets, total } = await BetsModel.find(options);

    return {
      bets: bets.map(bet => this.mapBetToResponse(bet)),
      total,
      page: options.page,
      limit: options.limit
    };
  }

  async updateBet(id: number, updates: Partial<BetRecord>): Promise<BetResponse | null> {
    // If updating sport_id, validate it exists
    if (updates.sport_id) {
      const sport = await this.sportsService.getSportById(updates.sport_id);
      if (!sport || !sport.is_active) {
        throw new Error(`Invalid or inactive sport ID: ${updates.sport_id}`);
      }
    }

    // If updating wager_amount or odds, recalculate potential payout
    if (updates.wager_amount || updates.odds) {
      const currentBet = await BetsModel.findById(id);
      if (currentBet) {
        const wagerAmount = updates.wager_amount ?? currentBet.wager_amount;
        const odds = updates.odds ?? currentBet.odds;
        updates.potential_payout = wagerAmount * odds;
      }
    }

    const bet = await BetsModel.update(id, updates);
    return bet ? this.mapBetToResponse(bet) : null;
  }

  async deleteBet(id: number): Promise<boolean> {
    return await BetsModel.delete(id);
  }

  async getBetsByFilters(filters: BetFilters, page: number = 1, limit: number = 50): Promise<{ bets: BetResponse[], total: number, page: number, limit: number }> {
    const options: BetQueryOptions = {
      page,
      limit,
      filters,
      sortBy: 'created_at',
      sortOrder: 'desc'
    };

    return await this.getBets(options);
  }

  async getBetsStatistics(filters?: BetFilters): Promise<BetStatistics> {
    return await BetsModel.getStatistics(filters);
  }

  async searchBets(query: string, limit: number = 20): Promise<BetResponse[]> {
    // Search by bet_id, group_name, or market
    const filters: BetFilters = {};
    // Note: This is a simplified search. In a real implementation, you might want to use PostgreSQL's full-text search
    const { bets } = await BetsModel.find({
      filters,
      limit,
      sortBy: 'created_at',
      sortOrder: 'desc'
    });

    // Filter results client-side for now (could be optimized with database search)
    const filtered = bets.filter(bet =>
      bet.bet_id.toLowerCase().includes(query.toLowerCase()) ||
      bet.group_name?.toLowerCase().includes(query.toLowerCase()) ||
      bet.market.toLowerCase().includes(query.toLowerCase())
    ).slice(0, limit);

    return filtered.map(bet => this.mapBetToResponse(bet));
  }

  async updateBetState(id: number, state: BetRecord['state']): Promise<BetResponse | null> {
    const validStates = ['pending', 'won', 'lost', 'cancelled', 'settled'];
    if (!validStates.includes(state)) {
      throw new Error(`Invalid bet state: ${state}`);
    }

    return await this.updateBet(id, { state });
  }

  // Bet Groups methods
  async createBetGroup(groupData: Omit<BetGroupRecord, 'id' | 'created_at' | 'updated_at'>): Promise<BetGroupResponse> {
    const group = await BetGroupsModel.create(groupData);
    const betCount = await this.getBetCountForGroup(group.id);
    return { ...this.mapBetGroupToResponse(group), bet_count: betCount };
  }

  async getBetGroupById(id: number): Promise<BetGroupResponse | null> {
    const group = await BetGroupsModel.findById(id);
    if (!group) return null;

    const betCount = await this.getBetCountForGroup(id);
    return { ...this.mapBetGroupToResponse(group), bet_count: betCount };
  }

  async getBetGroupsByPlayer(playerId: number): Promise<BetGroupResponse[]> {
    const groups = await BetGroupsModel.findByPlayerId(playerId);
    const groupsWithCounts = await Promise.all(
      groups.map(async (group) => {
        const betCount = await this.getBetCountForGroup(group.id);
        return { ...this.mapBetGroupToResponse(group), bet_count: betCount };
      })
    );
    return groupsWithCounts;
  }

  async updateBetGroup(id: number, updates: Partial<BetGroupRecord>): Promise<BetGroupResponse | null> {
    const group = await BetGroupsModel.update(id, updates);
    if (!group) return null;

    const betCount = await this.getBetCountForGroup(id);
    return { ...this.mapBetGroupToResponse(group), bet_count: betCount };
  }

  async deleteBetGroup(id: number): Promise<boolean> {
    // Check if group has bets before deleting
    const betCount = await this.getBetCountForGroup(id);
    if (betCount > 0) {
      throw new Error(`Cannot delete bet group with ${betCount} bets. Remove bets first.`);
    }

    return await BetGroupsModel.delete(id);
  }

  private async getBetCountForGroup(groupId: number): Promise<number> {
    const { total } = await BetsModel.find({
      filters: { bet_group_id: groupId }
    });
    return total;
  }

  private mapBetToResponse(bet: BetRecord): BetResponse {
    return {
      id: bet.id,
      bet_group_id: bet.bet_group_id,
      player_id: bet.player_id,
      agent_id: bet.agent_id,
      event_id: bet.event_id,
      bet_id: bet.bet_id,
      free_bet_id: bet.free_bet_id,
      group_kind: bet.group_kind,
      group_name: bet.group_name,
      state: bet.state,
      sport_id: bet.sport_id,
      market: bet.market,
      wager_amount: bet.wager_amount,
      odds: bet.odds,
      potential_payout: bet.potential_payout,
      grade_time: bet.grade_time,
      bet_time: bet.bet_time,
      time_until_score: bet.time_until_score
    };
  }

  private mapBetGroupToResponse(group: BetGroupRecord): Omit<BetGroupResponse, 'bet_count'> {
    return {
      id: group.id,
      name: group.name,
      kind: group.kind,
      player_id: group.player_id,
      total_wager: group.total_wager,
      total_potential_payout: group.total_potential_payout,
      state: group.state
    };
  }
}

