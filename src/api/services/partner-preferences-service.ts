import { PartnerPreferencesModel } from '../../database/models/partner-preferences-model';
import { PartnerPreferencesRecord, PartnerPreferencesResponse, PartnerPreferencesQueryOptions, PartnerPreferencesStatistics } from '../../database/types/partner-preferences-types';
import { SportsService } from './sports-service';

export class PartnerPreferencesService {
  private sportsService: SportsService;

  constructor() {
    this.sportsService = new SportsService();
  }

  async createPartnerPreferences(partnerData: Omit<PartnerPreferencesRecord, 'id' | 'created_at' | 'updated_at'>): Promise<PartnerPreferencesResponse> {
    // Validate jurisdiction
    const validJurisdictions = ['UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA'];
    if (!validJurisdictions.includes(partnerData.jurisdiction)) {
      throw new Error(`Invalid jurisdiction: ${partnerData.jurisdiction}`);
    }

    // Validate preferred sports if provided
    if (partnerData.preferred_sports && partnerData.preferred_sports.length > 0) {
      for (const sportId of partnerData.preferred_sports) {
        const sport = await this.sportsService.getSportById(sportId);
        if (!sport || !sport.is_active) {
          throw new Error(`Invalid or inactive sport ID: ${sportId}`);
        }
      }
    }

    const preferences = await PartnerPreferencesModel.create(partnerData);
    return this.mapPreferencesToResponse(preferences);
  }

  async getPartnerPreferencesById(id: number): Promise<PartnerPreferencesResponse | null> {
    const preferences = await PartnerPreferencesModel.findById(id);
    return preferences ? this.mapPreferencesToResponse(preferences) : null;
  }

  async getPartnerPreferencesByPartnerId(partnerId: number): Promise<PartnerPreferencesResponse | null> {
    const preferences = await PartnerPreferencesModel.findByPartnerId(partnerId);
    return preferences ? this.mapPreferencesToResponse(preferences) : null;
  }

  async getPartnerPreferences(options: PartnerPreferencesQueryOptions = {}): Promise<{ preferences: PartnerPreferencesResponse[], total: number, page?: number, limit?: number }> {
    const { preferences, total } = await PartnerPreferencesModel.find(options);

    return {
      preferences: preferences.map(pref => this.mapPreferencesToResponse(pref)),
      total,
      page: options.page,
      limit: options.limit
    };
  }

  async updatePartnerPreferences(id: number, updates: Partial<PartnerPreferencesRecord>): Promise<PartnerPreferencesResponse | null> {
    // Validate jurisdiction if being updated
    if (updates.jurisdiction) {
      const validJurisdictions = ['UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA'];
      if (!validJurisdictions.includes(updates.jurisdiction)) {
        throw new Error(`Invalid jurisdiction: ${updates.jurisdiction}`);
      }
    }

    // Validate preferred sports if being updated
    if (updates.preferred_sports && updates.preferred_sports.length > 0) {
      for (const sportId of updates.preferred_sports) {
        const sport = await this.sportsService.getSportById(sportId);
        if (!sport || !sport.is_active) {
          throw new Error(`Invalid or inactive sport ID: ${sportId}`);
        }
      }
    }

    const preferences = await PartnerPreferencesModel.update(id, updates);
    return preferences ? this.mapPreferencesToResponse(preferences) : null;
  }

  async updatePartnerPreferencesByPartnerId(partnerId: number, updates: Partial<PartnerPreferencesRecord>): Promise<PartnerPreferencesResponse | null> {
    // Same validations as above
    if (updates.jurisdiction) {
      const validJurisdictions = ['UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA'];
      if (!validJurisdictions.includes(updates.jurisdiction)) {
        throw new Error(`Invalid jurisdiction: ${updates.jurisdiction}`);
      }
    }

    if (updates.preferred_sports && updates.preferred_sports.length > 0) {
      for (const sportId of updates.preferred_sports) {
        const sport = await this.sportsService.getSportById(sportId);
        if (!sport || !sport.is_active) {
          throw new Error(`Invalid or inactive sport ID: ${sportId}`);
        }
      }
    }

    const preferences = await PartnerPreferencesModel.updateByPartnerId(partnerId, updates);
    return preferences ? this.mapPreferencesToResponse(preferences) : null;
  }

  async deletePartnerPreferences(id: number): Promise<boolean> {
    return await PartnerPreferencesModel.delete(id);
  }

  async activatePartner(id: number): Promise<PartnerPreferencesResponse | null> {
    const preferences = await PartnerPreferencesModel.activatePartner(id);
    return preferences ? this.mapPreferencesToResponse(preferences) : null;
  }

  async deactivatePartner(id: number): Promise<PartnerPreferencesResponse | null> {
    const preferences = await PartnerPreferencesModel.deactivatePartner(id);
    return preferences ? this.mapPreferencesToResponse(preferences) : null;
  }

  async getPartnerPreferencesByJurisdiction(jurisdiction: string): Promise<PartnerPreferencesResponse[]> {
    const preferences = await PartnerPreferencesModel.findByJurisdiction(jurisdiction);
    return preferences.map(pref => this.mapPreferencesToResponse(pref));
  }

  async getActivePartnerPreferences(): Promise<PartnerPreferencesResponse[]> {
    const preferences = await PartnerPreferencesModel.findActivePartners();
    return preferences.map(pref => this.mapPreferencesToResponse(pref));
  }

  async getPartnerPreferencesStatistics(): Promise<PartnerPreferencesStatistics> {
    return await PartnerPreferencesModel.getStatistics();
  }

  async validatePartnerBetLimits(partnerId: number, betAmount: number): Promise<{ valid: boolean; reason?: string }> {
    const preferences = await this.getPartnerPreferencesByPartnerId(partnerId);
    if (!preferences) {
      return { valid: false, reason: 'Partner preferences not found' };
    }

    const limits = preferences.betting_limits;
    if (betAmount < limits.min_bet_amount) {
      return { valid: false, reason: `Bet amount below minimum: ${limits.min_bet_amount}` };
    }

    if (betAmount > limits.max_bet_amount) {
      return { valid: false, reason: `Bet amount exceeds maximum: ${limits.max_bet_amount}` };
    }

    return { valid: true };
  }

  async checkAutoApprovalEligibility(partnerId: number, betAmount: number): Promise<boolean> {
    const preferences = await this.getPartnerPreferencesByPartnerId(partnerId);
    if (!preferences) return false;

    return betAmount <= preferences.operational_settings.auto_approval_limit;
  }

  async getPreferredSportsForPartner(partnerId: number): Promise<number[]> {
    const preferences = await this.getPartnerPreferencesByPartnerId(partnerId);
    return preferences?.preferred_sports || [];
  }

  private mapPreferencesToResponse(preferences: PartnerPreferencesRecord): PartnerPreferencesResponse {
    return {
      id: preferences.id,
      partner_id: preferences.partner_id,
      partner_name: preferences.partner_name,
      jurisdiction: preferences.jurisdiction,
      preferred_sports: preferences.preferred_sports,
      betting_limits: preferences.betting_limits,
      commission_rates: preferences.commission_rates,
      risk_preferences: preferences.risk_preferences,
      notification_settings: preferences.notification_settings,
      operational_settings: preferences.operational_settings,
      is_active: preferences.is_active
    };
  }
}

