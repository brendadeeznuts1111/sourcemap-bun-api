import Joi from 'joi';

export const createPartnerPreferencesSchema = Joi.object({
  partner_id: Joi.number().integer().positive().required(),
  partner_name: Joi.string().max(255).required(),
  jurisdiction: Joi.string().valid('UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA').required(),
  preferred_sports: Joi.array().items(Joi.number().integer().positive()).default([]),
  betting_limits: Joi.object({
    max_bet_amount: Joi.number().positive().precision(2).default(1000.00),
    max_daily_bet: Joi.number().positive().precision(2).default(5000.00),
    max_monthly_bet: Joi.number().positive().precision(2).default(25000.00),
    min_bet_amount: Joi.number().positive().precision(2).default(1.00)
  }).default(),
  commission_rates: Joi.object({
    standard_rate: Joi.number().min(0).max(1).precision(3).default(0.05),
    volume_bonus_rate: Joi.number().min(0).max(1).precision(3).default(0.08),
    special_events_rate: Joi.number().min(0).max(1).precision(3).default(0.10)
  }).default(),
  risk_preferences: Joi.object({
    max_risk_exposure: Joi.number().positive().precision(2).default(10000.00),
    preferred_odds_range: Joi.object({
      min: Joi.number().positive().precision(2).default(1.50),
      max: Joi.number().positive().precision(2).default(10.00)
    }).default(),
    excluded_markets: Joi.array().items(Joi.string()).default([])
  }).default(),
  notification_settings: Joi.object({
    email_notifications: Joi.boolean().default(true),
    sms_notifications: Joi.boolean().default(false),
    bet_confirmations: Joi.boolean().default(true),
    payment_alerts: Joi.boolean().default(true),
    risk_alerts: Joi.boolean().default(true)
  }).default(),
  operational_settings: Joi.object({
    auto_approval_limit: Joi.number().positive().precision(2).default(500.00),
    manual_review_threshold: Joi.number().positive().precision(2).default(1000.00),
    timezone: Joi.string().default('UTC'),
    currency: Joi.string().length(3).default('USD')
  }).default(),
  is_active: Joi.boolean().default(true)
});

export const updatePartnerPreferencesSchema = Joi.object({
  partner_id: Joi.number().integer().positive(),
  partner_name: Joi.string().max(255),
  jurisdiction: Joi.string().valid('UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA'),
  preferred_sports: Joi.array().items(Joi.number().integer().positive()),
  betting_limits: Joi.object({
    max_bet_amount: Joi.number().positive().precision(2),
    max_daily_bet: Joi.number().positive().precision(2),
    max_monthly_bet: Joi.number().positive().precision(2),
    min_bet_amount: Joi.number().positive().precision(2)
  }),
  commission_rates: Joi.object({
    standard_rate: Joi.number().min(0).max(1).precision(3),
    volume_bonus_rate: Joi.number().min(0).max(1).precision(3),
    special_events_rate: Joi.number().min(0).max(1).precision(3)
  }),
  risk_preferences: Joi.object({
    max_risk_exposure: Joi.number().positive().precision(2),
    preferred_odds_range: Joi.object({
      min: Joi.number().positive().precision(2),
      max: Joi.number().positive().precision(2)
    }),
    excluded_markets: Joi.array().items(Joi.string())
  }),
  notification_settings: Joi.object({
    email_notifications: Joi.boolean(),
    sms_notifications: Joi.boolean(),
    bet_confirmations: Joi.boolean(),
    payment_alerts: Joi.boolean(),
    risk_alerts: Joi.boolean()
  }),
  operational_settings: Joi.object({
    auto_approval_limit: Joi.number().positive().precision(2),
    manual_review_threshold: Joi.number().positive().precision(2),
    timezone: Joi.string(),
    currency: Joi.string().length(3)
  }),
  is_active: Joi.boolean()
}).min(1); // At least one field must be provided for update

export const partnerPreferencesQuerySchema = Joi.object({
  page: Joi.number().integer().positive().default(1),
  limit: Joi.number().integer().positive().max(1000).default(50),
  sortBy: Joi.string().valid('id', 'partner_id', 'partner_name', 'jurisdiction', 'is_active', 'created_at').default('created_at'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  filters: Joi.object({
    partner_id: Joi.number().integer().positive(),
    jurisdiction: Joi.string().valid('UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA'),
    is_active: Joi.boolean()
  }).default({})
});

export const partnerPreferencesIdSchema = Joi.object({
  id: Joi.number().integer().positive().required()
});

export const partnerIdSchema = Joi.object({
  partnerId: Joi.number().integer().positive().required()
});

export const jurisdictionSchema = Joi.object({
  jurisdiction: Joi.string().valid('UK', 'DE', 'US', 'CN', 'global', 'FR', 'ES', 'IT', 'AU', 'CA').required()
});

export const betValidationSchema = Joi.object({
  partnerId: Joi.number().integer().positive().required(),
  betAmount: Joi.number().positive().precision(2).required()
});

