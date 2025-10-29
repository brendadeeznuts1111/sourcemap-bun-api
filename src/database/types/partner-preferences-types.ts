export interface PartnerPreferencesRecord {
  id: number;
  partner_id: number;
  partner_name: string;
  jurisdiction: string;
  preferred_sports: number[];
  betting_limits: {
    max_bet_amount: number;
    max_daily_bet: number;
    max_monthly_bet: number;
    min_bet_amount: number;
  };
  commission_rates: {
    standard_rate: number;
    volume_bonus_rate: number;
    special_events_rate: number;
  };
  risk_preferences: {
    max_risk_exposure: number;
    preferred_odds_range: {
      min: number;
      max: number;
    };
    excluded_markets: string[];
  };
  notification_settings: {
    email_notifications: boolean;
    sms_notifications: boolean;
    bet_confirmations: boolean;
    payment_alerts: boolean;
    risk_alerts: boolean;
  };
  operational_settings: {
    auto_approval_limit: number;
    manual_review_threshold: number;
    timezone: string;
    currency: string;
  };
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface PartnerPreferencesResponse {
  id: number;
  partner_id: number;
  partner_name: string;
  jurisdiction: string;
  preferred_sports: number[];
  betting_limits: {
    max_bet_amount: number;
    max_daily_bet: number;
    max_monthly_bet: number;
    min_bet_amount: number;
  };
  commission_rates: {
    standard_rate: number;
    volume_bonus_rate: number;
    special_events_rate: number;
  };
  risk_preferences: {
    max_risk_exposure: number;
    preferred_odds_range: {
      min: number;
      max: number;
    };
    excluded_markets: string[];
  };
  notification_settings: {
    email_notifications: boolean;
    sms_notifications: boolean;
    bet_confirmations: boolean;
    payment_alerts: boolean;
    risk_alerts: boolean;
  };
  operational_settings: {
    auto_approval_limit: number;
    manual_review_threshold: number;
    timezone: string;
    currency: string;
  };
  is_active: boolean;
}

export interface PartnerPreferencesQueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: {
    partner_id?: number;
    jurisdiction?: string;
    is_active?: boolean;
  };
}

export interface PartnerPreferencesStatistics {
  total_partners: number;
  active_partners: number;
  by_jurisdiction: { [jurisdiction: string]: number };
  average_commission_rate: number;
  total_risk_exposure: number;
}

