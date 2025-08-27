-- Enhanced schema with new features
-- Users table (enhanced)
CREATE TABLE IF NOT EXISTS users (
    discord_id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    total_count INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    xp INTEGER DEFAULT 0,
    join_date INTEGER NOT NULL,
    streak_current INTEGER DEFAULT 0,
    streak_best INTEGER DEFAULT 0,
    last_hotdog_date INTEGER DEFAULT 0,
    favorite_ingredients TEXT, -- JSON array of favorite ingredients
    team_id INTEGER, -- FK to teams table
    FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Enhanced hot dog logs with individual hot dog tracking
CREATE TABLE IF NOT EXISTS hotdog_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    count INTEGER NOT NULL,
    timestamp INTEGER NOT NULL,
    ingredients TEXT,
    event_id INTEGER,
    user_notes TEXT, -- User's personal notes about this log
    photo_url TEXT, -- URL/path to uploaded photo
    FOREIGN KEY (user_id) REFERENCES users(discord_id),
    FOREIGN KEY (event_id) REFERENCES events(id)
);

-- Individual hot dogs within a log entry
CREATE TABLE IF NOT EXISTS individual_hotdogs (
    hotdog_id TEXT PRIMARY KEY, -- Format: YYYYMMDD-USERID-LOGID-INDEX (e.g., 20241201-123456789-1-2)
    log_id INTEGER NOT NULL,
    user_id TEXT NOT NULL,
    hotdog_index INTEGER NOT NULL, -- 1, 2, 3, etc. within the log
    ingredients TEXT,
    hotdog_info TEXT, -- Detailed info about this specific hot dog
    photo_url TEXT, -- Individual photo for this hot dog
    notes TEXT, -- Notes specific to this hot dog
    timestamp INTEGER NOT NULL,
    FOREIGN KEY (log_id) REFERENCES hotdog_logs(id),
    FOREIGN KEY (user_id) REFERENCES users(discord_id)
);

-- Teams system
CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    creator_id TEXT NOT NULL,
    created_date INTEGER NOT NULL,
    is_role_based INTEGER DEFAULT 0, -- 1 if auto-created from Discord role
    discord_role_id TEXT, -- Discord role ID if role-based
    total_hotdogs INTEGER DEFAULT 0,
    member_count INTEGER DEFAULT 0,
    FOREIGN KEY (creator_id) REFERENCES users(discord_id)
);

-- Team membership (for user-created teams)
CREATE TABLE IF NOT EXISTS team_members (
    team_id INTEGER NOT NULL,
    user_id TEXT NOT NULL,
    joined_date INTEGER NOT NULL,
    PRIMARY KEY (team_id, user_id),
    FOREIGN KEY (team_id) REFERENCES teams(id),
    FOREIGN KEY (user_id) REFERENCES users(discord_id)
);

-- Daily/Weekly challenges system
CREATE TABLE IF NOT EXISTS challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    challenge_type TEXT NOT NULL, -- 'daily', 'weekly'
    requirement_type TEXT NOT NULL, -- 'count', 'ingredients', 'streak', 'team'
    requirement_value INTEGER NOT NULL,
    reward_xp INTEGER NOT NULL,
    reward_description TEXT,
    start_date INTEGER NOT NULL,
    end_date INTEGER NOT NULL,
    created_by TEXT NOT NULL, -- Admin who created it
    active INTEGER DEFAULT 1,
    FOREIGN KEY (created_by) REFERENCES users(discord_id)
);

-- User challenge progress
CREATE TABLE IF NOT EXISTS user_challenge_progress (
    user_id TEXT NOT NULL,
    challenge_id INTEGER NOT NULL,
    progress INTEGER DEFAULT 0,
    completed INTEGER DEFAULT 0,
    completed_date INTEGER,
    PRIMARY KEY (user_id, challenge_id),
    FOREIGN KEY (user_id) REFERENCES users(discord_id),
    FOREIGN KEY (challenge_id) REFERENCES challenges(id)
);

-- Hot Dog of the Day system
CREATE TABLE IF NOT EXISTS hotdog_of_the_day (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL UNIQUE, -- YYYY-MM-DD format
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    featured_ingredients TEXT NOT NULL,
    xp_bonus INTEGER NOT NULL,
    created_by TEXT,
    FOREIGN KEY (created_by) REFERENCES users(discord_id)
);

-- Server events (enhanced)
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    start_date INTEGER NOT NULL,
    end_date INTEGER NOT NULL,
    multiplier REAL NOT NULL DEFAULT 1.0,
    active INTEGER DEFAULT 1,
    event_type TEXT DEFAULT 'xp_boost', -- 'xp_boost', 'challenge', 'team_competition'
    created_by TEXT,
    FOREIGN KEY (created_by) REFERENCES users(discord_id)
);

-- Achievements (existing)
CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    requirement_type TEXT NOT NULL,
    requirement_value INTEGER NOT NULL,
    icon_emoji TEXT NOT NULL
);

-- User achievements (existing)
CREATE TABLE IF NOT EXISTS user_achievements (
    user_id TEXT NOT NULL,
    achievement_id INTEGER NOT NULL,
    earned_date INTEGER NOT NULL,
    PRIMARY KEY (user_id, achievement_id),
    FOREIGN KEY (user_id) REFERENCES users(discord_id),
    FOREIGN KEY (achievement_id) REFERENCES achievements(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_hotdog_logs_user_id ON hotdog_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_hotdog_logs_timestamp ON hotdog_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_individual_hotdogs_user_id ON individual_hotdogs(user_id);
CREATE INDEX IF NOT EXISTS idx_individual_hotdogs_timestamp ON individual_hotdogs(timestamp);
CREATE INDEX IF NOT EXISTS idx_individual_hotdogs_log_id ON individual_hotdogs(log_id);
CREATE INDEX IF NOT EXISTS idx_events_active ON events(active);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_teams_creator ON teams(creator_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_challenges_active ON challenges(active);
CREATE INDEX IF NOT EXISTS idx_challenges_dates ON challenges(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_hotdog_of_the_day_date ON hotdog_of_the_day(date);