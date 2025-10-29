-- Create bet_groups table
CREATE TABLE IF NOT EXISTS bet_groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    kind VARCHAR(100),
    player_id INTEGER NOT NULL,
    total_wager DECIMAL(15,2) NOT NULL DEFAULT 0,
    total_potential_payout DECIMAL(15,2) NOT NULL DEFAULT 0,
    state VARCHAR(50) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create bets table
CREATE TABLE IF NOT EXISTS bets (
    id SERIAL PRIMARY KEY,
    bet_group_id INTEGER REFERENCES bet_groups(id),
    player_id INTEGER NOT NULL,
    agent_id INTEGER,
    event_id INTEGER NOT NULL,
    bet_id VARCHAR(255) NOT NULL UNIQUE,
    free_bet_id VARCHAR(255),
    group_kind VARCHAR(100),
    group_name VARCHAR(255),
    state VARCHAR(50) NOT NULL DEFAULT 'pending',
    sport_id INTEGER NOT NULL,
    market VARCHAR(255) NOT NULL,
    wager_amount DECIMAL(15,2) NOT NULL,
    odds DECIMAL(10,3) NOT NULL,
    potential_payout DECIMAL(15,2) NOT NULL,
    grade_time TIMESTAMP WITH TIME ZONE NOT NULL,
    bet_time TIMESTAMP WITH TIME ZONE NOT NULL,
    time_until_score INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bets_bet_group_id ON bets (bet_group_id);
CREATE INDEX IF NOT EXISTS idx_bets_player_id ON bets (player_id);
CREATE INDEX IF NOT EXISTS idx_bets_agent_id ON bets (agent_id);
CREATE INDEX IF NOT EXISTS idx_bets_event_id ON bets (event_id);
CREATE INDEX IF NOT EXISTS idx_bets_bet_id ON bets (bet_id);
CREATE INDEX IF NOT EXISTS idx_bets_free_bet_id ON bets (free_bet_id);
CREATE INDEX IF NOT EXISTS idx_bets_state ON bets (state);
CREATE INDEX IF NOT EXISTS idx_bets_sport_id ON bets (sport_id);
CREATE INDEX IF NOT EXISTS idx_bets_market ON bets (market);
CREATE INDEX IF NOT EXISTS idx_bets_grade_time ON bets (grade_time);
CREATE INDEX IF NOT EXISTS idx_bets_bet_time ON bets (bet_time);
CREATE INDEX IF NOT EXISTS idx_bets_wager_amount ON bets (wager_amount);

-- Create indexes for bet_groups
CREATE INDEX IF NOT EXISTS idx_bet_groups_player_id ON bet_groups (player_id);
CREATE INDEX IF NOT EXISTS idx_bet_groups_state ON bet_groups (state);
CREATE INDEX IF NOT EXISTS idx_bet_groups_created_at ON bet_groups (created_at);

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_bets_updated_at ON bets;
CREATE TRIGGER update_bets_updated_at
    BEFORE UPDATE ON bets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_bet_groups_updated_at ON bet_groups;
CREATE TRIGGER update_bet_groups_updated_at
    BEFORE UPDATE ON bet_groups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample bet data
INSERT INTO bet_groups (id, name, kind, player_id, total_wager, total_potential_payout, state) VALUES
    (1, 'Sample Bet Group 1', 'single', 1001, 100.00, 190.00, 'pending'),
    (2, 'Sample Bet Group 2', 'parlay', 1002, 50.00, 150.00, 'won'),
    (3, 'Sample Bet Group 3', 'single', 1003, 75.00, 142.50, 'lost')
ON CONFLICT (id) DO NOTHING;

INSERT INTO bets (bet_group_id, player_id, agent_id, event_id, bet_id, free_bet_id, group_kind, group_name, state, sport_id, market, wager_amount, odds, potential_payout, grade_time, bet_time, time_until_score) VALUES
    (1, 1001, 201, 5001, 'BET_001', NULL, 'single', 'Sample Bet Group 1', 'pending', 5, 'Moneyline', 100.00, 1.90, 190.00, '2025-10-28 14:30:00+00', '2025-10-28 14:25:00+00', 300),
    (2, 1002, 202, 5002, 'BET_002', 'FREE_001', 'parlay', 'Sample Bet Group 2', 'won', 2, 'Spread', 50.00, 3.00, 150.00, '2025-10-28 16:00:00+00', '2025-10-28 15:45:00+00', 900),
    (3, 1003, NULL, 5003, 'BET_003', NULL, 'single', 'Sample Bet Group 3', 'lost', 5, 'Total Points', 75.00, 1.90, 142.50, '2025-10-28 18:00:00+00', '2025-10-28 17:50:00+00', 600)
ON CONFLICT (bet_id) DO NOTHING;
