-- Create sports table
CREATE TABLE IF NOT EXISTS sports (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sports_name ON sports (name);
CREATE INDEX IF NOT EXISTS idx_sports_category ON sports (category);
CREATE INDEX IF NOT EXISTS idx_sports_is_active ON sports (is_active);
CREATE INDEX IF NOT EXISTS idx_sports_created_at ON sports (created_at);

-- Create trigger for updated_at
CREATE TRIGGER update_sports_updated_at
    BEFORE UPDATE ON sports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert initial sports data
INSERT INTO sports (id, name, category) VALUES
    (1, 'Baseball', 'american'),
    (2, 'Basketball', 'american'),
    (3, 'Football', 'american'),
    (4, 'Hockey', 'american'),
    (5, 'Soccer', 'international'),
    (6, 'Fighting', 'combat'),
    (7, 'Golf', 'individual'),
    (8, 'Tennis', 'racquet'),
    (9, 'Motor Racing', 'racing'),
    (10, 'Horse Racing', 'racing'),
    (11, 'Olympics', 'international'),
    (13, 'Boxing', 'combat'),
    (27, 'MMA', 'combat'),
    (33, 'Football Futures', 'futures'),
    (36, 'Basketball Futures', 'futures'),
    (37, 'Baseball Futures', 'futures'),
    (39, 'Entertainment', 'entertainment'),
    (55, 'Soccer Futures', 'futures'),
    (63, 'Tennis Futures', 'futures'),
    (86, 'Handball', 'team'),
    (87, 'Cricket', 'international'),
    (88, 'Volleyball', 'team'),
    (89, 'Futsal', 'team'),
    (90, 'Bandy', 'international'),
    (92, 'Rugby', 'international'),
    (93, 'Table Tennis', 'racquet'),
    (94, 'Australian Rules', 'international'),
    (95, 'Badminton', 'racquet'),
    (98, 'Snooker', 'individual'),
    (102, 'College Basketball', 'american'),
    (103, 'Rugby Union Dummy', 'international'),
    (104, 'Rugby League Dummy', 'international'),
    (105, 'Politics', 'entertainment'),
    (110, 'Beach Volleyball', 'water'),
    (113, 'Water Polo', 'water'),
    (114, 'E-Sports', 'entertainment'),
    (118, 'Darts', 'individual'),
    (119, 'Liga MX', 'international'),
    (120, 'Field Hockey', 'team'),
    (121, 'LFA', 'international'),
    (122, 'Lacrosse', 'team'),
    (124, 'Cycling', 'individual'),
    (172, 'Curling', 'winter'),
    (190, 'Softball', 'american'),
    (218, 'Padel', 'racquet')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    updated_at = NOW();
