const { promisify } = require('util');

class DatabaseOperations {
    constructor(database) {
        this.db = database.getDatabase();
        // Promisify database methods for easier async/await usage
        this.get = promisify(this.db.get.bind(this.db));
        this.all = promisify(this.db.all.bind(this.db));
        this.run = promisify(this.db.run.bind(this.db));
    }

    // User operations
    async createUser(discordId, username) {
        const joinDate = Date.now();
        await this.run(
            'INSERT OR IGNORE INTO users (discord_id, username, join_date) VALUES (?, ?, ?)',
            [discordId, username, joinDate]
        );
        return this.getUser(discordId);
    }

    async getUser(discordId) {
        return await this.get('SELECT * FROM users WHERE discord_id = ?', [discordId]);
    }

    async updateUser(discordId, updates) {
        const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(updates), discordId];
        await this.run(`UPDATE users SET ${setClause} WHERE discord_id = ?`, values);
        return this.getUser(discordId);
    }

    async getAllUsers() {
        return await this.all('SELECT * FROM users ORDER BY total_count DESC');
    }

    async getLeaderboard(limit = 10, timeframe = 'all') {
        let query = 'SELECT * FROM users ORDER BY total_count DESC LIMIT ?';
        let params = [limit];

        if (timeframe !== 'all') {
            const now = Date.now();
            let timeLimit;
            
            switch (timeframe) {
                case 'daily':
                    timeLimit = now - (24 * 60 * 60 * 1000);
                    break;
                case 'weekly':
                    timeLimit = now - (7 * 24 * 60 * 60 * 1000);
                    break;
                case 'monthly':
                    timeLimit = now - (30 * 24 * 60 * 60 * 1000);
                    break;
                default:
                    return this.getLeaderboard(limit, 'all');
            }

            query = `
                SELECT u.*, COALESCE(SUM(h.count), 0) as period_count 
                FROM users u 
                LEFT JOIN hotdog_logs h ON u.discord_id = h.user_id AND h.timestamp >= ? 
                GROUP BY u.discord_id 
                ORDER BY period_count DESC 
                LIMIT ?
            `;
            params = [timeLimit, limit];
        }

        return await this.all(query, params);
    }

    // Hot dog log operations
    async logHotdogs(userId, count, ingredients = null, eventId = null) {
        const timestamp = Date.now();
        const result = await this.run(
            'INSERT INTO hotdog_logs (user_id, count, timestamp, ingredients, event_id) VALUES (?, ?, ?, ?, ?)',
            [userId, count, timestamp, ingredients, eventId]
        );
        
        // Update user totals and XP
        const user = await this.getUser(userId);
        if (user) {
            const activeEvent = await this.getActiveEvent();
            const multiplier = activeEvent ? activeEvent.multiplier : 1.0;
            const xpGain = Math.floor(count * 10 * multiplier);
            
            await this.updateUser(userId, {
                total_count: user.total_count + count,
                xp: user.xp + xpGain,
                level: Math.floor((user.xp + xpGain) / 100) + 1
            });

            // Update streak
            await this.updateStreak(userId);
        }

        return result;
    }

    async getUserLogs(userId, limit = 50) {
        return await this.all(
            'SELECT h.*, e.name as event_name FROM hotdog_logs h LEFT JOIN events e ON h.event_id = e.id WHERE h.user_id = ? ORDER BY h.timestamp DESC LIMIT ?',
            [userId, limit]
        );
    }

    async getServerStats() {
        const totalHotdogs = await this.get('SELECT SUM(count) as total FROM hotdog_logs');
        const totalUsers = await this.get('SELECT COUNT(*) as count FROM users');
        const todayStart = Date.now() - (24 * 60 * 60 * 1000);
        const todayHotdogs = await this.get('SELECT SUM(count) as total FROM hotdog_logs WHERE timestamp >= ?', [todayStart]);
        
        return {
            totalHotdogs: totalHotdogs.total || 0,
            totalUsers: totalUsers.count || 0,
            todayHotdogs: todayHotdogs.total || 0
        };
    }

    // Event operations
    async createEvent(name, description, durationDays, multiplier) {
        const startDate = Date.now();
        const endDate = startDate + (durationDays * 24 * 60 * 60 * 1000);
        
        return await this.run(
            'INSERT INTO events (name, description, start_date, end_date, multiplier, active) VALUES (?, ?, ?, ?, ?, 1)',
            [name, description, startDate, endDate, multiplier]
        );
    }

    async getActiveEvent() {
        const now = Date.now();
        return await this.get(
            'SELECT * FROM events WHERE active = 1 AND start_date <= ? AND end_date > ? LIMIT 1',
            [now, now]
        );
    }

    async getAllEvents() {
        return await this.all('SELECT * FROM events ORDER BY start_date DESC');
    }

    async endEvent(eventName) {
        return await this.run('UPDATE events SET active = 0 WHERE name = ?', [eventName]);
    }

    // Achievement operations
    async getAllAchievements() {
        return await this.all('SELECT * FROM achievements ORDER BY requirement_value ASC');
    }

    async getUserAchievements(userId) {
        return await this.all(`
            SELECT a.*, ua.earned_date 
            FROM achievements a 
            JOIN user_achievements ua ON a.id = ua.achievement_id 
            WHERE ua.user_id = ? 
            ORDER BY ua.earned_date DESC
        `, [userId]);
    }

    async awardAchievement(userId, achievementId) {
        const earnedDate = Date.now();
        return await this.run(
            'INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, earned_date) VALUES (?, ?, ?)',
            [userId, achievementId, earnedDate]
        );
    }

    async checkAndAwardAchievements(userId) {
        const user = await this.getUser(userId);
        const userAchievements = await this.getUserAchievements(userId);
        const allAchievements = await this.getAllAchievements();
        const earnedIds = new Set(userAchievements.map(ua => ua.id));
        const newAchievements = [];

        for (const achievement of allAchievements) {
            if (earnedIds.has(achievement.id)) continue;

            let qualified = false;
            switch (achievement.requirement_type) {
                case 'total_count':
                    qualified = user.total_count >= achievement.requirement_value;
                    break;
                case 'streak':
                    qualified = user.streak_current >= achievement.requirement_value || user.streak_best >= achievement.requirement_value;
                    break;
                case 'event_participation':
                    const eventLogs = await this.all('SELECT * FROM hotdog_logs WHERE user_id = ? AND event_id IS NOT NULL', [userId]);
                    qualified = eventLogs.length >= achievement.requirement_value;
                    break;
                case 'single_entry':
                    const bigEntry = await this.get('SELECT MAX(count) as max_count FROM hotdog_logs WHERE user_id = ?', [userId]);
                    qualified = bigEntry.max_count >= achievement.requirement_value;
                    break;
                case 'ingredients_used':
                    const ingredientLogs = await this.all('SELECT * FROM hotdog_logs WHERE user_id = ? AND ingredients IS NOT NULL', [userId]);
                    qualified = ingredientLogs.length >= achievement.requirement_value;
                    break;
            }

            if (qualified) {
                await this.awardAchievement(userId, achievement.id);
                newAchievements.push(achievement);
            }
        }

        return newAchievements;
    }

    // Streak operations
    async updateStreak(userId) {
        const user = await this.getUser(userId);
        const now = Date.now();
        const oneDayAgo = now - (24 * 60 * 60 * 1000);
        const twoDaysAgo = now - (2 * 24 * 60 * 60 * 1000);

        // Check if user logged today
        const todayLog = await this.get(
            'SELECT * FROM hotdog_logs WHERE user_id = ? AND timestamp >= ? LIMIT 1',
            [userId, oneDayAgo]
        );

        if (!todayLog) return; // No log today, don't update streak

        // Check if user logged yesterday
        const yesterdayLog = await this.get(
            'SELECT * FROM hotdog_logs WHERE user_id = ? AND timestamp >= ? AND timestamp < ? LIMIT 1',
            [userId, twoDaysAgo, oneDayAgo]
        );

        let newStreak = 1;
        if (yesterdayLog || (user.last_hotdog_date >= twoDaysAgo && user.last_hotdog_date < oneDayAgo)) {
            newStreak = user.streak_current + 1;
        }

        const updates = {
            streak_current: newStreak,
            streak_best: Math.max(user.streak_best, newStreak),
            last_hotdog_date: now
        };

        await this.updateUser(userId, updates);
    }

    // Ingredient tracking
    async getIngredientStats(userId) {
        const logs = await this.all(
            'SELECT ingredients FROM hotdog_logs WHERE user_id = ? AND ingredients IS NOT NULL',
            [userId]
        );

        const ingredientCounts = {};
        logs.forEach(log => {
            const ingredients = log.ingredients.split(',').map(i => i.trim().toLowerCase());
            ingredients.forEach(ingredient => {
                ingredientCounts[ingredient] = (ingredientCounts[ingredient] || 0) + 1;
            });
        });

        return Object.entries(ingredientCounts)
            .map(([ingredient, count]) => ({ ingredient, count }))
            .sort((a, b) => b.count - a.count);
    }
}

module.exports = DatabaseOperations;