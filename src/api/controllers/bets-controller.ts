import { Request, Response } from 'express';
import { BetsService } from '../services/bets-service';
import { ExpressResponse } from '../lib/express-response';
import { logger } from '../utils/logger';
import { BetQueryOptions, BetFilters } from '../../database/types/bets-types';

export class BetsController {
  private betsService: BetsService;

  constructor() {
    this.betsService = new BetsService();
  }

  // Create a new bet
  async createBet(req: Request, res: Response): Promise<void> {
    try {
      const betData = req.body;
      const bet = await this.betsService.createBet(betData);
      ExpressResponse.success(res, bet, 'Bet created successfully', 201);
    } catch (error: any) {
      logger.error('Error creating bet:', error);
      ExpressResponse.error(res, error.message || 'Failed to create bet', 400);
    }
  }

  // Get all bets with optional filtering and pagination
  async getBets(req: Request, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        limit = 50,
        sortBy = 'created_at',
        sortOrder = 'desc',
        ...filters
      } = req.query;

      const options: BetQueryOptions = {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
        filters: this.parseFilters(filters)
      };

      const result = await this.betsService.getBets(options);
      ExpressResponse.success(res, result, 'Bets retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving bets:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve bets', 500);
    }
  }

  // Get bet by ID
  async getBetById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const betId = parseInt(id);

      if (isNaN(betId)) {
        return ExpressResponse.error(res, 'Invalid bet ID', 400);
      }

      const bet = await this.betsService.getBetById(betId);
      if (!bet) {
        return ExpressResponse.error(res, 'Bet not found', 404);
      }

      ExpressResponse.success(res, bet, 'Bet retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving bet:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve bet', 500);
    }
  }

  // Get bet by bet_id (string identifier)
  async getBetByBetId(req: Request, res: Response): Promise<void> {
    try {
      const { betId } = req.params;

      const bet = await this.betsService.getBetByBetId(betId);
      if (!bet) {
        return ExpressResponse.error(res, 'Bet not found', 404);
      }

      ExpressResponse.success(res, bet, 'Bet retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving bet:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve bet', 500);
    }
  }

  // Update bet
  async updateBet(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const betId = parseInt(id);
      const updates = req.body;

      if (isNaN(betId)) {
        return ExpressResponse.error(res, 'Invalid bet ID', 400);
      }

      const bet = await this.betsService.updateBet(betId, updates);
      if (!bet) {
        return ExpressResponse.error(res, 'Bet not found', 404);
      }

      ExpressResponse.success(res, bet, 'Bet updated successfully');
    } catch (error: any) {
      logger.error('Error updating bet:', error);
      ExpressResponse.error(res, error.message || 'Failed to update bet', 400);
    }
  }

  // Delete bet
  async deleteBet(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const betId = parseInt(id);

      if (isNaN(betId)) {
        return ExpressResponse.error(res, 'Invalid bet ID', 400);
      }

      const deleted = await this.betsService.deleteBet(betId);
      if (!deleted) {
        return ExpressResponse.error(res, 'Bet not found', 404);
      }

      ExpressResponse.success(res, null, 'Bet deleted successfully');
    } catch (error: any) {
      logger.error('Error deleting bet:', error);
      ExpressResponse.error(res, error.message || 'Failed to delete bet', 500);
    }
  }

  // Update bet state
  async updateBetState(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const betId = parseInt(id);
      const { state } = req.body;

      if (isNaN(betId)) {
        return ExpressResponse.error(res, 'Invalid bet ID', 400);
      }

      const bet = await this.betsService.updateBetState(betId, state);
      if (!bet) {
        return ExpressResponse.error(res, 'Bet not found', 404);
      }

      ExpressResponse.success(res, bet, 'Bet state updated successfully');
    } catch (error: any) {
      logger.error('Error updating bet state:', error);
      ExpressResponse.error(res, error.message || 'Failed to update bet state', 400);
    }
  }

  // Search bets
  async searchBets(req: Request, res: Response): Promise<void> {
    try {
      const { query, limit = 20 } = req.query;

      if (!query || typeof query !== 'string') {
        return ExpressResponse.error(res, 'Search query is required', 400);
      }

      const bets = await this.betsService.searchBets(query, parseInt(limit as string));
      ExpressResponse.success(res, { bets, total: bets.length }, 'Bets search completed successfully');
    } catch (error: any) {
      logger.error('Error searching bets:', error);
      ExpressResponse.error(res, error.message || 'Failed to search bets', 500);
    }
  }

  // Get bets statistics
  async getBetsStatistics(req: Request, res: Response): Promise<void> {
    try {
      const filters = this.parseFilters(req.query);
      const stats = await this.betsService.getBetsStatistics(filters);
      ExpressResponse.success(res, stats, 'Bets statistics retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving bets statistics:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve bets statistics', 500);
    }
  }

  // Bet Groups endpoints
  async createBetGroup(req: Request, res: Response): Promise<void> {
    try {
      const groupData = req.body;
      const group = await this.betsService.createBetGroup(groupData);
      ExpressResponse.success(res, group, 'Bet group created successfully', 201);
    } catch (error: any) {
      logger.error('Error creating bet group:', error);
      ExpressResponse.error(res, error.message || 'Failed to create bet group', 400);
    }
  }

  async getBetGroupById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const groupId = parseInt(id);

      if (isNaN(groupId)) {
        return ExpressResponse.error(res, 'Invalid bet group ID', 400);
      }

      const group = await this.betsService.getBetGroupById(groupId);
      if (!group) {
        return ExpressResponse.error(res, 'Bet group not found', 404);
      }

      ExpressResponse.success(res, group, 'Bet group retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving bet group:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve bet group', 500);
    }
  }

  async getBetGroupsByPlayer(req: Request, res: Response): Promise<void> {
    try {
      const { playerId } = req.params;
      const playerIdNum = parseInt(playerId);

      if (isNaN(playerIdNum)) {
        return ExpressResponse.error(res, 'Invalid player ID', 400);
      }

      const groups = await this.betsService.getBetGroupsByPlayer(playerIdNum);
      ExpressResponse.success(res, { groups, total: groups.length }, 'Bet groups retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving bet groups:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve bet groups', 500);
    }
  }

  async updateBetGroup(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const groupId = parseInt(id);
      const updates = req.body;

      if (isNaN(groupId)) {
        return ExpressResponse.error(res, 'Invalid bet group ID', 400);
      }

      const group = await this.betsService.updateBetGroup(groupId, updates);
      if (!group) {
        return ExpressResponse.error(res, 'Bet group not found', 404);
      }

      ExpressResponse.success(res, group, 'Bet group updated successfully');
    } catch (error: any) {
      logger.error('Error updating bet group:', error);
      ExpressResponse.error(res, error.message || 'Failed to update bet group', 400);
    }
  }

  async deleteBetGroup(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const groupId = parseInt(id);

      if (isNaN(groupId)) {
        return ExpressResponse.error(res, 'Invalid bet group ID', 400);
      }

      const deleted = await this.betsService.deleteBetGroup(groupId);
      if (!deleted) {
        return ExpressResponse.error(res, 'Bet group not found', 404);
      }

      ExpressResponse.success(res, null, 'Bet group deleted successfully');
    } catch (error: any) {
      logger.error('Error deleting bet group:', error);
      ExpressResponse.error(res, error.message || 'Failed to delete bet group', 400);
    }
  }

  // Helper method to parse filters from query parameters
  private parseFilters(queryParams: any): BetFilters {
    const filters: BetFilters = {};

    if (queryParams.date_from) filters.date_from = new Date(queryParams.date_from);
    if (queryParams.date_to) filters.date_to = new Date(queryParams.date_to);
    if (queryParams.date_type) filters.date_type = queryParams.date_type;
    if (queryParams.player_id) filters.player_id = parseInt(queryParams.player_id);
    if (queryParams.agent_id) filters.agent_id = parseInt(queryParams.agent_id);
    if (queryParams.event_id) filters.event_id = parseInt(queryParams.event_id);
    if (queryParams.bet_id) filters.bet_id = queryParams.bet_id;
    if (queryParams.bet_group_id) filters.bet_group_id = parseInt(queryParams.bet_group_id);
    if (queryParams.free_bet_id) filters.free_bet_id = queryParams.free_bet_id;
    if (queryParams.group_kind) filters.group_kind = queryParams.group_kind;
    if (queryParams.group_name) filters.group_name = queryParams.group_name;
    if (queryParams.state) filters.state = queryParams.state;
    if (queryParams.sport_id) filters.sport_id = parseInt(queryParams.sport_id);
    if (queryParams.market) filters.market = queryParams.market;
    if (queryParams.min_wager) filters.min_wager = parseFloat(queryParams.min_wager);
    if (queryParams.max_time_until_score) filters.max_time_until_score = parseInt(queryParams.max_time_until_score);

    return filters;
  }
}

