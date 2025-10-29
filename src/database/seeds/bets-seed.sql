-- Insert sample bet data for testing
-- Note: This will be run after the bets migration, so the tables should already exist

-- Insert additional bet groups
INSERT INTO bet_groups (id, name, kind, player_id, total_wager, total_potential_payout, state) VALUES
    (4, 'Parlay Bet Group', 'parlay', 1004, 200.00, 800.00, 'pending'),
    (5, 'Single Bets Collection', 'single', 1005, 150.00, 225.00, 'won'),
    (6, 'Mixed Outcomes Group', 'parlay', 1006, 300.00, 900.00, 'lost'),
    (7, 'High Roller Bets', 'single', 1007, 1000.00, 2000.00, 'pending'),
    (8, 'Weekend Specials', 'parlay', 1008, 500.00, 1500.00, 'won')
ON CONFLICT (id) DO NOTHING;

-- Insert additional bets with various scenarios
INSERT INTO bets (bet_group_id, player_id, agent_id, event_id, bet_id, free_bet_id, group_kind, group_name, state, sport_id, market, wager_amount, odds, potential_payout, grade_time, bet_time, time_until_score) VALUES
    -- More soccer bets
    (4, 1004, 203, 5004, 'BET_004', NULL, 'parlay', 'Parlay Bet Group', 'pending', 5, 'Over/Under', 50.00, 2.10, 105.00, '2025-10-29 15:00:00+00', '2025-10-29 14:45:00+00', 900),
    (4, 1004, 203, 5005, 'BET_005', NULL, 'parlay', 'Parlay Bet Group', 'pending', 5, 'Both Teams To Score', 75.00, 1.85, 138.75, '2025-10-29 17:30:00+00', '2025-10-29 17:15:00+00', 900),
    (4, 1004, 203, 5006, 'BET_006', NULL, 'parlay', 'Parlay Bet Group', 'pending', 5, 'Draw No Bet', 75.00, 2.50, 187.50, '2025-10-29 20:00:00+00', '2025-10-29 19:45:00+00', 900),

    -- Basketball bets
    (5, 1005, NULL, 5007, 'BET_007', 'FREE_002', 'single', 'Single Bets Collection', 'won', 2, 'Moneyline', 50.00, 1.90, 95.00, '2025-10-28 19:00:00+00', '2025-10-28 18:45:00+00', 900),
    (5, 1005, NULL, 5008, 'BET_008', NULL, 'single', 'Single Bets Collection', 'won', 2, 'Point Spread', 100.00, 1.85, 185.00, '2025-10-28 21:30:00+00', '2025-10-28 21:15:00+00', 900),

    -- Mixed outcomes
    (6, 1006, 204, 5009, 'BET_009', NULL, 'parlay', 'Mixed Outcomes Group', 'won', 5, 'Moneyline', 100.00, 2.20, 220.00, '2025-10-27 16:00:00+00', '2025-10-27 15:45:00+00', 900),
    (6, 1006, 204, 5010, 'BET_010', NULL, 'parlay', 'Mixed Outcomes Group', 'lost', 2, 'Total Points', 200.00, 1.90, 380.00, '2025-10-27 18:30:00+00', '2025-10-27 18:15:00+00', 900),

    -- High roller bets
    (7, 1007, 205, 5011, 'BET_011', NULL, 'single', 'High Roller Bets', 'pending', 1, 'Moneyline', 500.00, 1.75, 875.00, '2025-10-30 20:00:00+00', '2025-10-30 19:45:00+00', 900),
    (7, 1007, 205, 5012, 'BET_012', NULL, 'single', 'High Roller Bets', 'pending', 1, 'Run Line', 500.00, 1.85, 925.00, '2025-10-30 22:00:00+00', '2025-10-30 21:45:00+00', 900),

    -- Weekend specials
    (8, 1008, 206, 5013, 'BET_013', NULL, 'parlay', 'Weekend Specials', 'won', 8, 'Match Winner', 100.00, 2.10, 210.00, '2025-10-26 14:00:00+00', '2025-10-26 13:45:00+00', 900),
    (8, 1008, 206, 5014, 'BET_014', NULL, 'parlay', 'Weekend Specials', 'won', 8, 'Set Handicap', 200.00, 1.80, 360.00, '2025-10-26 16:30:00+00', '2025-10-26 16:15:00+00', 900),
    (8, 1008, 206, 5015, 'BET_015', NULL, 'parlay', 'Weekend Specials', 'won', 8, 'Total Games', 200.00, 1.95, 390.00, '2025-10-26 19:00:00+00', '2025-10-26 18:45:00+00', 900),

    -- Additional individual bets
    (NULL, 1009, NULL, 5016, 'BET_016', NULL, 'single', NULL, 'cancelled', 4, 'Moneyline', 25.00, 2.50, 62.50, '2025-10-25 19:30:00+00', '2025-10-25 19:15:00+00', 900),
    (NULL, 1010, 207, 5017, 'BET_017', 'FREE_003', 'single', NULL, 'settled', 5, 'Corner Kicks', 40.00, 1.70, 68.00, '2025-10-24 21:00:00+00', '2025-10-24 20:45:00+00', 900),
    (NULL, 1011, NULL, 5018, 'BET_018', NULL, 'single', NULL, 'pending', 87, 'Match Odds', 30.00, 3.00, 90.00, '2025-10-31 15:30:00+00', '2025-10-31 15:15:00+00', 900),
    (NULL, 1012, 208, 5019, 'BET_019', NULL, 'single', NULL, 'lost', 3, 'Moneyline', 60.00, 1.60, 96.00, '2025-10-23 13:00:00+00', '2025-10-23 12:45:00+00', 900),
    (NULL, 1013, NULL, 5020, 'BET_020', NULL, 'single', NULL, 'won', 7, 'Stroke Play', 45.00, 2.20, 99.00, '2025-10-22 10:00:00+00', '2025-10-22 09:45:00+00', 900)
ON CONFLICT (bet_id) DO NOTHING;

