-- Create partner_preferences table
CREATE TABLE IF NOT EXISTS partner_preferences (
    id SERIAL PRIMARY KEY,
    partner_id INTEGER NOT NULL UNIQUE,
    partner_name VARCHAR(255) NOT NULL,
    jurisdiction VARCHAR(100) NOT NULL,
    preferred_sports INTEGER[] DEFAULT '{}',
    betting_limits JSONB DEFAULT '{
        "max_bet_amount": 1000.00,
        "max_daily_bet": 5000.00,
        "max_monthly_bet": 25000.00,
        "min_bet_amount": 1.00
    }',
    commission_rates JSONB DEFAULT '{
        "standard_rate": 0.05,
        "volume_bonus_rate": 0.08,
        "special_events_rate": 0.10
    }',
    risk_preferences JSONB DEFAULT '{
        "max_risk_exposure": 10000.00,
        "preferred_odds_range": {"min": 1.50, "max": 10.00},
        "excluded_markets": []
    }',
    notification_settings JSONB DEFAULT '{
        "email_notifications": true,
        "sms_notifications": false,
        "bet_confirmations": true,
        "payment_alerts": true,
        "risk_alerts": true
    }',
    operational_settings JSONB DEFAULT '{
        "auto_approval_limit": 500.00,
        "manual_review_threshold": 1000.00,
        "timezone": "UTC",
        "currency": "USD"
    }',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_partner_preferences_partner_id ON partner_preferences (partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_preferences_jurisdiction ON partner_preferences (jurisdiction);
CREATE INDEX IF NOT EXISTS idx_partner_preferences_is_active ON partner_preferences (is_active);
CREATE INDEX IF NOT EXISTS idx_partner_preferences_created_at ON partner_preferences (created_at);

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_partner_preferences_updated_at ON partner_preferences;
CREATE TRIGGER update_partner_preferences_updated_at
    BEFORE UPDATE ON partner_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample partner preferences data
INSERT INTO partner_preferences (partner_id, partner_name, jurisdiction, preferred_sports, betting_limits, commission_rates, risk_preferences, notification_settings, operational_settings) VALUES
    (1001, 'Premium Partners Ltd', 'UK', '{5,2,1}', '{"max_bet_amount": 5000.00, "max_daily_bet": 25000.00, "max_monthly_bet": 100000.00, "min_bet_amount": 5.00}', '{"standard_rate": 0.08, "volume_bonus_rate": 0.12, "special_events_rate": 0.15}', '{"max_risk_exposure": 50000.00, "preferred_odds_range": {"min": 1.20, "max": 15.00}, "excluded_markets": []}', '{"email_notifications": true, "sms_notifications": true, "bet_confirmations": true, "payment_alerts": true, "risk_alerts": true}', '{"auto_approval_limit": 2000.00, "manual_review_threshold": 5000.00, "timezone": "Europe/London", "currency": "GBP"}'),
    (1002, 'European Sports Network', 'DE', '{5,4,2}', '{"max_bet_amount": 3000.00, "max_daily_bet": 15000.00, "max_monthly_bet": 75000.00, "min_bet_amount": 2.50}', '{"standard_rate": 0.06, "volume_bonus_rate": 0.10, "special_events_rate": 0.12}', '{"max_risk_exposure": 30000.00, "preferred_odds_range": {"min": 1.30, "max": 12.00}, "excluded_markets": ["asian_handicap"]}', '{"email_notifications": true, "sms_notifications": false, "bet_confirmations": true, "payment_alerts": true, "risk_alerts": true}', '{"auto_approval_limit": 1000.00, "manual_review_threshold": 3000.00, "timezone": "Europe/Berlin", "currency": "EUR"}'),
    (1003, 'North American Affiliates', 'US', '{1,2,3}', '{"max_bet_amount": 10000.00, "max_daily_bet": 50000.00, "max_monthly_bet": 200000.00, "min_bet_amount": 10.00}', '{"standard_rate": 0.10, "volume_bonus_rate": 0.15, "special_events_rate": 0.18}', '{"max_risk_exposure": 100000.00, "preferred_odds_range": {"min": 1.10, "max": 20.00}, "excluded_markets": []}', '{"email_notifications": true, "sms_notifications": true, "bet_confirmations": false, "payment_alerts": true, "risk_alerts": true}', '{"auto_approval_limit": 5000.00, "manual_review_threshold": 10000.00, "timezone": "America/New_York", "currency": "USD"}'),
    (1004, 'Asian Markets Inc', 'CN', '{7,8,5}', '{"max_bet_amount": 2000.00, "max_daily_bet": 10000.00, "max_monthly_bet": 50000.00, "min_bet_amount": 1.00}', '{"standard_rate": 0.04, "volume_bonus_rate": 0.07, "special_events_rate": 0.08}', '{"max_risk_exposure": 20000.00, "preferred_odds_range": {"min": 1.40, "max": 8.00}, "excluded_markets": ["draw_no_bet"]}', '{"email_notifications": true, "sms_notifications": false, "bet_confirmations": true, "payment_alerts": false, "risk_alerts": true}', '{"auto_approval_limit": 500.00, "manual_review_threshold": 2000.00, "timezone": "Asia/Shanghai", "currency": "CNY"}'),
    (1005, 'Global Sports Partners', 'global', '{5,2,1,4}', '{"max_bet_amount": 2500.00, "max_daily_bet": 12500.00, "max_monthly_bet": 62500.00, "min_bet_amount": 1.50}', '{"standard_rate": 0.07, "volume_bonus_rate": 0.11, "special_events_rate": 0.13}', '{"max_risk_exposure": 25000.00, "preferred_odds_range": {"min": 1.25, "max": 11.00}, "excluded_markets": []}', '{"email_notifications": true, "sms_notifications": true, "bet_confirmations": true, "payment_alerts": true, "risk_alerts": false}', '{"auto_approval_limit": 750.00, "manual_review_threshold": 2500.00, "timezone": "UTC", "currency": "USD"}')
ON CONFLICT (partner_id) DO NOTHING;
