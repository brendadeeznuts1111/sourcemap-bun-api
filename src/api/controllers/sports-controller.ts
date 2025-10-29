import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth-middleware';
import { SportsService } from '../services/sports-service';
import {
  ApiResponse,
  ErrorResponse,
  PaginatedResponse
} from '../types/api-types';
import {
  SportResponse,
  SportsListResponse,
  CreateSportRequest,
  UpdateSportRequest
} from '../../database/types/sports-types';
import { logger } from '../utils/logger';
import { metrics } from '../utils/metrics';

export class SportsController {
  private sportsService: SportsService;

  constructor() {
    this.sportsService = new SportsService();
  }

  // Get all sports with filtering and pagination
  async getSports(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const {
        page = '1',
        limit = '50',
        sortBy = 'name',
        sortOrder = 'asc',
        category,
        is_active,
        name
      } = req.query;

      const options = {
        page: parseInt(page as string, 10),
        limit: Math.min(parseInt(limit as string, 10), 100), // Max 100 per page
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
        filters: {
          ...(category && { category: category as string }),
          ...(is_active !== undefined && { is_active: is_active === 'true' }),
          ...(name && { name: name as string })
        }
      };

      logger.info('Fetching sports', { options, userId: req.user?.id });

      const result = await this.sportsService.getSports(options);

      metrics.timing('sports.list.duration', Date.now() - startTime);
      metrics.increment('sports.list.requests');

      const response: PaginatedResponse<SportResponse> = {
        success: true,
        data: result.items,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch sports', { error, userId: req.user?.id });
      metrics.increment('sports.list.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORTS_FETCH_FAILED',
          message: error instanceof Error ? error.message : 'Failed to fetch sports',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Get active sports for dropdowns
  async getActiveSports(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('Fetching active sports', { userId: req.user?.id });

      const sports = await this.sportsService.getActiveSports();

      metrics.timing('sports.active.duration', Date.now() - startTime);
      metrics.increment('sports.active.requests');

      const response: ApiResponse<SportResponse[]> = {
        success: true,
        data: sports,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch active sports', { error, userId: req.user?.id });
      metrics.increment('sports.active.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'ACTIVE_SPORTS_FETCH_FAILED',
          message: error instanceof Error ? error.message : 'Failed to fetch active sports',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Get sport by ID
  async getSportById(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const { id } = req.params;
      const sportId = parseInt(id, 10);

      if (isNaN(sportId)) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'INVALID_SPORT_ID',
            message: 'Sport ID must be a valid number',
            timestamp: new Date().toISOString()
          }
        };
        return res.status(400).json(errorResponse);
      }

      logger.info('Fetching sport by ID', { sportId, userId: req.user?.id });

      const sport = await this.sportsService.getSportById(sportId);

      metrics.timing('sports.get.duration', Date.now() - startTime);
      metrics.increment('sports.get.requests');

      if (!sport) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'SPORT_NOT_FOUND',
            message: `Sport with ID ${sportId} not found`,
            timestamp: new Date().toISOString()
          }
        };
        return res.status(404).json(errorResponse);
      }

      const response: ApiResponse<SportResponse> = {
        success: true,
        data: sport,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch sport', { error, sportId: req.params.id, userId: req.user?.id });
      metrics.increment('sports.get.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORT_FETCH_FAILED',
          message: error instanceof Error ? error.message : 'Failed to fetch sport',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Search sports by name
  async searchSports(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const { q: query, limit = '10' } = req.query;

      if (!query || typeof query !== 'string') {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'MISSING_SEARCH_QUERY',
            message: 'Search query parameter "q" is required',
            timestamp: new Date().toISOString()
          }
        };
        return res.status(400).json(errorResponse);
      }

      const limitNum = Math.min(parseInt(limit as string, 10), 50); // Max 50 results

      logger.info('Searching sports', { query, limit: limitNum, userId: req.user?.id });

      const sports = await this.sportsService.searchSports(query, limitNum);

      metrics.timing('sports.search.duration', Date.now() - startTime);
      metrics.increment('sports.search.requests');

      const response: ApiResponse<SportResponse[]> = {
        success: true,
        data: sports,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to search sports', { error, query: req.query.q, userId: req.user?.id });
      metrics.increment('sports.search.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORTS_SEARCH_FAILED',
          message: error instanceof Error ? error.message : 'Failed to search sports',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Get sports by category
  async getSportsByCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const { category } = req.params;

      logger.info('Fetching sports by category', { category, userId: req.user?.id });

      const sports = await this.sportsService.getSportsByCategory(category);

      metrics.timing('sports.category.duration', Date.now() - startTime);
      metrics.increment('sports.category.requests');

      const response: ApiResponse<SportResponse[]> = {
        success: true,
        data: sports,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch sports by category', { error, category: req.params.category, userId: req.user?.id });
      metrics.increment('sports.category.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORTS_CATEGORY_FETCH_FAILED',
          message: error instanceof Error ? error.message : 'Failed to fetch sports by category',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Create new sport
  async createSport(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const sportData: CreateSportRequest = req.body;

      logger.info('Creating sport', { sportData, userId: req.user?.id });

      const sport = await this.sportsService.createSport(sportData);

      metrics.timing('sports.create.duration', Date.now() - startTime);
      metrics.increment('sports.create.requests');

      const response: ApiResponse<SportResponse> = {
        success: true,
        data: sport,
        timestamp: new Date().toISOString()
      };

      res.status(201).json(response);
    } catch (error) {
      logger.error('Failed to create sport', { error, sportData: req.body, userId: req.user?.id });
      metrics.increment('sports.create.errors');

      const statusCode = error instanceof Error && error.message.includes('already exists') ? 409 : 500;

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: statusCode === 409 ? 'SPORT_ALREADY_EXISTS' : 'SPORT_CREATE_FAILED',
          message: error instanceof Error ? error.message : 'Failed to create sport',
          timestamp: new Date().toISOString()
        }
      };

      res.status(statusCode).json(errorResponse);
    }
  }

  // Update sport
  async updateSport(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const { id } = req.params;
      const sportId = parseInt(id, 10);
      const updates: UpdateSportRequest = req.body;

      if (isNaN(sportId)) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'INVALID_SPORT_ID',
            message: 'Sport ID must be a valid number',
            timestamp: new Date().toISOString()
          }
        };
        return res.status(400).json(errorResponse);
      }

      logger.info('Updating sport', { sportId, updates, userId: req.user?.id });

      const sport = await this.sportsService.updateSport(sportId, updates);

      metrics.timing('sports.update.duration', Date.now() - startTime);
      metrics.increment('sports.update.requests');

      if (!sport) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'SPORT_NOT_FOUND',
            message: `Sport with ID ${sportId} not found`,
            timestamp: new Date().toISOString()
          }
        };
        return res.status(404).json(errorResponse);
      }

      const response: ApiResponse<SportResponse> = {
        success: true,
        data: sport,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to update sport', { error, sportId: req.params.id, updates: req.body, userId: req.user?.id });
      metrics.increment('sports.update.errors');

      const statusCode = error instanceof Error && error.message.includes('already exists') ? 409 : 500;

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: statusCode === 409 ? 'SPORT_NAME_CONFLICT' : 'SPORT_UPDATE_FAILED',
          message: error instanceof Error ? error.message : 'Failed to update sport',
          timestamp: new Date().toISOString()
        }
      };

      res.status(statusCode).json(errorResponse);
    }
  }

  // Deactivate sport
  async deactivateSport(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const { id } = req.params;
      const sportId = parseInt(id, 10);

      if (isNaN(sportId)) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'INVALID_SPORT_ID',
            message: 'Sport ID must be a valid number',
            timestamp: new Date().toISOString()
          }
        };
        return res.status(400).json(errorResponse);
      }

      logger.info('Deactivating sport', { sportId, userId: req.user?.id });

      const success = await this.sportsService.deactivateSport(sportId);

      metrics.timing('sports.deactivate.duration', Date.now() - startTime);
      metrics.increment('sports.deactivate.requests');

      if (!success) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'SPORT_NOT_FOUND',
            message: `Sport with ID ${sportId} not found`,
            timestamp: new Date().toISOString()
          }
        };
        return res.status(404).json(errorResponse);
      }

      const response: ApiResponse<{ message: string }> = {
        success: true,
        data: { message: `Sport ${sportId} deactivated successfully` },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to deactivate sport', { error, sportId: req.params.id, userId: req.user?.id });
      metrics.increment('sports.deactivate.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORT_DEACTIVATE_FAILED',
          message: error instanceof Error ? error.message : 'Failed to deactivate sport',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Activate sport
  async activateSport(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      const { id } = req.params;
      const sportId = parseInt(id, 10);

      if (isNaN(sportId)) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'INVALID_SPORT_ID',
            message: 'Sport ID must be a valid number',
            timestamp: new Date().toISOString()
          }
        };
        return res.status(400).json(errorResponse);
      }

      logger.info('Activating sport', { sportId, userId: req.user?.id });

      const success = await this.sportsService.activateSport(sportId);

      metrics.timing('sports.activate.duration', Date.now() - startTime);
      metrics.increment('sports.activate.requests');

      if (!success) {
        const errorResponse: ErrorResponse = {
          success: false,
          error: {
            code: 'SPORT_NOT_FOUND',
            message: `Sport with ID ${sportId} not found`,
            timestamp: new Date().toISOString()
          }
        };
        return res.status(404).json(errorResponse);
      }

      const response: ApiResponse<{ message: string }> = {
        success: true,
        data: { message: `Sport ${sportId} activated successfully` },
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to activate sport', { error, sportId: req.params.id, userId: req.user?.id });
      metrics.increment('sports.activate.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORT_ACTIVATE_FAILED',
          message: error instanceof Error ? error.message : 'Failed to activate sport',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }

  // Get sports statistics
  async getSportsStatistics(req: AuthenticatedRequest, res: Response): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('Fetching sports statistics', { userId: req.user?.id });

      const stats = await this.sportsService.getSportsStatistics();

      metrics.timing('sports.stats.duration', Date.now() - startTime);
      metrics.increment('sports.stats.requests');

      const response: ApiResponse<typeof stats> = {
        success: true,
        data: stats,
        timestamp: new Date().toISOString()
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch sports statistics', { error, userId: req.user?.id });
      metrics.increment('sports.stats.errors');

      const errorResponse: ErrorResponse = {
        success: false,
        error: {
          code: 'SPORTS_STATS_FAILED',
          message: error instanceof Error ? error.message : 'Failed to fetch sports statistics',
          timestamp: new Date().toISOString()
        }
      };

      res.status(500).json(errorResponse);
    }
  }
}

