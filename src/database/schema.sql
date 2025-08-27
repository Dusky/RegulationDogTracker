-- Users table
CREATE TABLE IF NOT EXISTS users (
    discord_id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    total_count INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    xp INTEGER DEFAULT 0,
    join_date INTEGER NOT NULL,
    streak_current INTEGER DEFAULT 0,
    streak_best INTEGER DEFAULT 0,
    last_hotdog_date INTEGER DEFAULT 0
);

-- Hot dog consumption logs
CREATE TABLE IF NOT EXISTS hotdog_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    count INTEGER NOT NULL,
    timestamp INTEGER NOT NULL,
    ingredients TEXT,
    event_id INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(discord_id),
    FOREIGN KEY (event_id) REFERENCES events(id)
);

-- Server events
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    start_date INTEGER NOT NULL,
    end_date INTEGER NOT NULL,
    multiplier REAL NOT NULL DEFAULT 1.0,
    active INTEGER DEFAULT 1
);

-- Achievements
CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    requirement_type TEXT NOT NULL,
    requirement_value INTEGER NOT NULL,
    icon_emoji TEXT NOT NULL
);

-- User achievements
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
CREATE INDEX IF NOT EXISTS idx_events_active ON events(active);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);