import { SportsModel } from '../../database/models/sports-model';
import {
  SportRecord,
  SportQueryOptions,
  CreateSportRequest,
  UpdateSportRequest,
  SportResponse,
  SportsListResponse,
  SPORT_CATEGORIES
} from '../../database/types/sports-types';
import { logger } from '../utils/logger';

export class SportsService {
  private sportsModel: SportsModel;

  constructor() {
    this.sportsModel = new SportsModel();
  }

  // Create a new sport
  async createSport(sportData: CreateSportRequest): Promise<SportResponse> {
    // Validate input
    this.validateCreateSportRequest(sportData);

    // Auto-assign category if not provided
    if (!sportData.category && sportData.id in SPORT_CATEGORIES) {
      sportData.category = SPORT_CATEGORIES[sportData.id];
    }

    try {
      const sport = await this.sportsModel.create(sportData);
      logger.info('Sport created successfully', { sportId: sport.id, name: sport.name });

      return this.transformToResponse(sport);
    } catch (error: any) {
      if (error.code === '23505') { // unique_violation
        throw new Error(`Sport with ID ${sportData.id} or name "${sportData.name}" already exists`);
      }
      throw error;
    }
  }

  // Get sport by ID
  async getSportById(id: number): Promise<SportResponse | null> {
    const sport = await this.sportsModel.findById(id);
    return sport ? this.transformToResponse(sport) : null;
  }

  // Get sport by name
  async getSportByName(name: string): Promise<SportResponse | null> {
    const sport = await this.sportsModel.findByName(name);
    return sport ? this.transformToResponse(sport) : null;
  }

  // Get all sports with filtering and pagination
  async getSports(options: SportQueryOptions = {}): Promise<SportsListResponse> {
    const result = await this.sportsModel.find(options);

    return {
      ...result,
      items: result.items.map(sport => this.transformToResponse(sport))
    };
  }

  // Get active sports for dropdowns
  async getActiveSports(): Promise<SportResponse[]> {
    const sports = await this.sportsModel.getActiveSports();
    return sports.map(sport => this.transformToResponse(sport));
  }

  // Update sport
  async updateSport(id: number, updates: UpdateSportRequest): Promise<SportResponse | null> {
    // Validate updates
    this.validateUpdateSportRequest(updates);

    try {
      const sport = await this.sportsModel.update(id, updates);
      if (!sport) {
        return null;
      }

      logger.info('Sport updated successfully', { sportId: id, updates });
      return this.transformToResponse(sport);
    } catch (error: any) {
      if (error.code === '23505') { // unique_violation
        throw new Error(`Sport name "${updates.name}" already exists`);
      }
      throw error;
    }
  }

  // Deactivate sport
  async deactivateSport(id: number): Promise<boolean> {
    const result = await this.sportsModel.deactivate(id);
    if (result) {
      logger.info('Sport deactivated successfully', { sportId: id });
    }
    return result;
  }

  // Activate sport
  async activateSport(id: number): Promise<boolean> {
    const result = await this.sportsModel.activate(id);
    if (result) {
      logger.info('Sport activated successfully', { sportId: id });
    }
    return result;
  }

  // Bulk upsert sports
  async bulkUpsertSports(sports: CreateSportRequest[]): Promise<{
    inserted: number;
    updated: number;
    failed: number;
  }> {
    // Validate all sports
    sports.forEach(sport => this.validateCreateSportRequest(sport));

    // Auto-assign categories
    sports.forEach(sport => {
      if (!sport.category && sport.id in SPORT_CATEGORIES) {
        sport.category = SPORT_CATEGORIES[sport.id];
      }
    });

    const result = await this.sportsModel.bulkUpsert(sports);
    logger.info('Bulk sports operation completed', result);

    return result;
  }

  // Get sports statistics
  async getSportsStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    byCategory: Record<string, number>;
  }> {
    return await this.sportsModel.getStatistics();
  }

  // Search sports by name (case-insensitive partial match)
  async searchSports(query: string, limit: number = 10): Promise<SportResponse[]> {
    if (!query || query.trim().length < 2) {
      throw new Error('Search query must be at least 2 characters long');
    }

    const result = await this.sportsModel.find({
      filters: { name: query.trim(), is_active: true },
      limit,
      sortBy: 'name'
    });

    return result.items.map(sport => this.transformToResponse(sport));
  }

  // Get sports by category
  async getSportsByCategory(category: string): Promise<SportResponse[]> {
    const result = await this.sportsModel.find({
      filters: { category, is_active: true },
      sortBy: 'name'
    });

    return result.items.map(sport => this.transformToResponse(sport));
  }

  // Validate create sport request
  private validateCreateSportRequest(sportData: CreateSportRequest): void {
    if (!sportData.id || sportData.id <= 0) {
      throw new Error('Sport ID must be a positive integer');
    }

    if (!sportData.name || sportData.name.trim().length === 0) {
      throw new Error('Sport name is required');
    }

    if (sportData.name.length > 100) {
      throw new Error('Sport name cannot exceed 100 characters');
    }

    if (sportData.category && sportData.category.length > 50) {
      throw new Error('Sport category cannot exceed 50 characters');
    }
  }

  // Validate update sport request
  private validateUpdateSportRequest(updates: UpdateSportRequest): void {
    if (updates.name !== undefined) {
      if (!updates.name || updates.name.trim().length === 0) {
        throw new Error('Sport name cannot be empty');
      }

      if (updates.name.length > 100) {
        throw new Error('Sport name cannot exceed 100 characters');
      }
    }

    if (updates.category && updates.category.length > 50) {
      throw new Error('Sport category cannot exceed 50 characters');
    }
  }

  // Transform database record to API response
  private transformToResponse(sport: SportRecord): SportResponse {
    return {
      id: sport.id,
      name: sport.name,
      category: sport.category,
      is_active: sport.is_active,
      created_at: sport.created_at.toISOString(),
      updated_at: sport.updated_at.toISOString()
    };
  }
}

