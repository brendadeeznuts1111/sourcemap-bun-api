import { Request, Response } from 'express';
import { PartnerPreferencesService } from '../services/partner-preferences-service';
import { ExpressResponse } from '../lib/express-response';
import { logger } from '../utils/logger';
import { PartnerPreferencesQueryOptions } from '../../database/types/partner-preferences-types';

export class PartnerPreferencesController {
  private partnerPreferencesService: PartnerPreferencesService;

  constructor() {
    this.partnerPreferencesService = new PartnerPreferencesService();
  }

  // Create partner preferences
  async createPartnerPreferences(req: Request, res: Response): Promise<void> {
    try {
      const preferencesData = req.body;
      const preferences = await this.partnerPreferencesService.createPartnerPreferences(preferencesData);
      ExpressResponse.success(res, preferences, 'Partner preferences created successfully', 201);
    } catch (error: any) {
      logger.error('Error creating partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to create partner preferences', 400);
    }
  }

  // Get all partner preferences with optional filtering and pagination
  async getPartnerPreferences(req: Request, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        limit = 50,
        sortBy = 'created_at',
        sortOrder = 'desc',
        ...filters
      } = req.query;

      const options: PartnerPreferencesQueryOptions = {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
        filters: this.parseFilters(filters)
      };

      const result = await this.partnerPreferencesService.getPartnerPreferences(options);
      ExpressResponse.success(res, result, 'Partner preferences retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve partner preferences', 500);
    }
  }

  // Get partner preferences by ID
  async getPartnerPreferencesById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const preferencesId = parseInt(id);

      if (isNaN(preferencesId)) {
        return ExpressResponse.error(res, 'Invalid partner preferences ID', 400);
      }

      const preferences = await this.partnerPreferencesService.getPartnerPreferencesById(preferencesId);
      if (!preferences) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, preferences, 'Partner preferences retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve partner preferences', 500);
    }
  }

  // Get partner preferences by partner ID
  async getPartnerPreferencesByPartnerId(req: Request, res: Response): Promise<void> {
    try {
      const { partnerId } = req.params;
      const partnerIdNum = parseInt(partnerId);

      if (isNaN(partnerIdNum)) {
        return ExpressResponse.error(res, 'Invalid partner ID', 400);
      }

      const preferences = await this.partnerPreferencesService.getPartnerPreferencesByPartnerId(partnerIdNum);
      if (!preferences) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, preferences, 'Partner preferences retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve partner preferences', 500);
    }
  }

  // Update partner preferences
  async updatePartnerPreferences(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const preferencesId = parseInt(id);
      const updates = req.body;

      if (isNaN(preferencesId)) {
        return ExpressResponse.error(res, 'Invalid partner preferences ID', 400);
      }

      const preferences = await this.partnerPreferencesService.updatePartnerPreferences(preferencesId, updates);
      if (!preferences) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, preferences, 'Partner preferences updated successfully');
    } catch (error: any) {
      logger.error('Error updating partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to update partner preferences', 400);
    }
  }

  // Update partner preferences by partner ID
  async updatePartnerPreferencesByPartnerId(req: Request, res: Response): Promise<void> {
    try {
      const { partnerId } = req.params;
      const partnerIdNum = parseInt(partnerId);
      const updates = req.body;

      if (isNaN(partnerIdNum)) {
        return ExpressResponse.error(res, 'Invalid partner ID', 400);
      }

      const preferences = await this.partnerPreferencesService.updatePartnerPreferencesByPartnerId(partnerIdNum, updates);
      if (!preferences) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, preferences, 'Partner preferences updated successfully');
    } catch (error: any) {
      logger.error('Error updating partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to update partner preferences', 400);
    }
  }

  // Delete partner preferences
  async deletePartnerPreferences(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const preferencesId = parseInt(id);

      if (isNaN(preferencesId)) {
        return ExpressResponse.error(res, 'Invalid partner preferences ID', 400);
      }

      const deleted = await this.partnerPreferencesService.deletePartnerPreferences(preferencesId);
      if (!deleted) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, null, 'Partner preferences deleted successfully');
    } catch (error: any) {
      logger.error('Error deleting partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to delete partner preferences', 500);
    }
  }

  // Activate partner
  async activatePartner(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const preferencesId = parseInt(id);

      if (isNaN(preferencesId)) {
        return ExpressResponse.error(res, 'Invalid partner preferences ID', 400);
      }

      const preferences = await this.partnerPreferencesService.activatePartner(preferencesId);
      if (!preferences) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, preferences, 'Partner activated successfully');
    } catch (error: any) {
      logger.error('Error activating partner:', error);
      ExpressResponse.error(res, error.message || 'Failed to activate partner', 500);
    }
  }

  // Deactivate partner
  async deactivatePartner(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const preferencesId = parseInt(id);

      if (isNaN(preferencesId)) {
        return ExpressResponse.error(res, 'Invalid partner preferences ID', 400);
      }

      const preferences = await this.partnerPreferencesService.deactivatePartner(preferencesId);
      if (!preferences) {
        return ExpressResponse.error(res, 'Partner preferences not found', 404);
      }

      ExpressResponse.success(res, preferences, 'Partner deactivated successfully');
    } catch (error: any) {
      logger.error('Error deactivating partner:', error);
      ExpressResponse.error(res, error.message || 'Failed to deactivate partner', 500);
    }
  }

  // Get partner preferences by jurisdiction
  async getPartnerPreferencesByJurisdiction(req: Request, res: Response): Promise<void> {
    try {
      const { jurisdiction } = req.params;

      const preferences = await this.partnerPreferencesService.getPartnerPreferencesByJurisdiction(jurisdiction);
      ExpressResponse.success(res, { preferences, total: preferences.length }, 'Partner preferences retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving partner preferences by jurisdiction:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve partner preferences', 500);
    }
  }

  // Get active partner preferences
  async getActivePartnerPreferences(req: Request, res: Response): Promise<void> {
    try {
      const preferences = await this.partnerPreferencesService.getActivePartnerPreferences();
      ExpressResponse.success(res, { preferences, total: preferences.length }, 'Active partner preferences retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving active partner preferences:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve active partner preferences', 500);
    }
  }

  // Get partner preferences statistics
  async getPartnerPreferencesStatistics(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.partnerPreferencesService.getPartnerPreferencesStatistics();
      ExpressResponse.success(res, stats, 'Partner preferences statistics retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving partner preferences statistics:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve partner preferences statistics', 500);
    }
  }

  // Validate bet limits for partner
  async validatePartnerBetLimits(req: Request, res: Response): Promise<void> {
    try {
      const { partnerId, betAmount } = req.body;

      const validation = await this.partnerPreferencesService.validatePartnerBetLimits(partnerId, betAmount);
      ExpressResponse.success(res, validation, 'Bet limit validation completed');
    } catch (error: any) {
      logger.error('Error validating bet limits:', error);
      ExpressResponse.error(res, error.message || 'Failed to validate bet limits', 400);
    }
  }

  // Check auto approval eligibility
  async checkAutoApprovalEligibility(req: Request, res: Response): Promise<void> {
    try {
      const { partnerId, betAmount } = req.body;

      const eligible = await this.partnerPreferencesService.checkAutoApprovalEligibility(partnerId, betAmount);
      ExpressResponse.success(res, { eligible }, 'Auto approval eligibility checked');
    } catch (error: any) {
      logger.error('Error checking auto approval eligibility:', error);
      ExpressResponse.error(res, error.message || 'Failed to check auto approval eligibility', 400);
    }
  }

  // Get preferred sports for partner
  async getPreferredSportsForPartner(req: Request, res: Response): Promise<void> {
    try {
      const { partnerId } = req.params;
      const partnerIdNum = parseInt(partnerId);

      if (isNaN(partnerIdNum)) {
        return ExpressResponse.error(res, 'Invalid partner ID', 400);
      }

      const preferredSports = await this.partnerPreferencesService.getPreferredSportsForPartner(partnerIdNum);
      ExpressResponse.success(res, { preferredSports }, 'Preferred sports retrieved successfully');
    } catch (error: any) {
      logger.error('Error retrieving preferred sports:', error);
      ExpressResponse.error(res, error.message || 'Failed to retrieve preferred sports', 500);
    }
  }

  // Helper method to parse filters from query parameters
  private parseFilters(queryParams: any): any {
    const filters: any = {};

    if (queryParams.partner_id) filters.partner_id = parseInt(queryParams.partner_id);
    if (queryParams.jurisdiction) filters.jurisdiction = queryParams.jurisdiction;
    if (queryParams.is_active !== undefined) filters.is_active = queryParams.is_active === 'true';

    return filters;
  }
}

