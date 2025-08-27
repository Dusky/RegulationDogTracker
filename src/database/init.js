const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

class Database {
    constructor(dbPath = './data/weeniehut.db') {
        this.dbPath = dbPath;
        this.db = null;
    }

    async initialize() {
        return new Promise((resolve, reject) => {
            // Ensure data directory exists
            const dataDir = path.dirname(this.dbPath);
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }

            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('Error opening database:', err.message);
                    reject(err);
                    return;
                }
                console.log('Connected to SQLite database');
                this.createTables().then(resolve).catch(reject);
            });
        });
    }

    async createTables() {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        return new Promise((resolve, reject) => {
            this.db.exec(schema, (err) => {
                if (err) {
                    console.error('Error creating tables:', err.message);
                    reject(err);
                    return;
                }
                console.log('Database tables created successfully');
                this.insertDefaultAchievements().then(resolve).catch(reject);
            });
        });
    }

    async insertDefaultAchievements() {
        const achievements = [
            { name: 'First Bite', description: 'Log your first hot dog!', requirement_type: 'total_count', requirement_value: 1, icon_emoji: '🌭' },
            { name: 'Getting Started', description: 'Log 5 hot dogs', requirement_type: 'total_count', requirement_value: 5, icon_emoji: '🔥' },
            { name: 'Hot Dog Enthusiast', description: 'Log 25 hot dogs', requirement_type: 'total_count', requirement_value: 25, icon_emoji: '⭐' },
            { name: 'Century Club', description: 'Log 100 hot dogs', requirement_type: 'total_count', requirement_value: 100, icon_emoji: '💯' },
            { name: 'Hot Dog Legend', description: 'Log 500 hot dogs', requirement_type: 'total_count', requirement_value: 500, icon_emoji: '👑' },
            { name: 'Hot Dog Master', description: 'Log 1000 hot dogs', requirement_type: 'total_count', requirement_value: 1000, icon_emoji: '🏆' },
            { name: 'Daily Habit', description: 'Maintain a 3-day streak', requirement_type: 'streak', requirement_value: 3, icon_emoji: '📅' },
            { name: 'Streak Master', description: 'Maintain a 7-day streak', requirement_type: 'streak', requirement_value: 7, icon_emoji: '🔥' },
            { name: 'Dedication', description: 'Maintain a 30-day streak', requirement_type: 'streak', requirement_value: 30, icon_emoji: '💪' },
            { name: 'Event Participant', description: 'Log hot dogs during an event', requirement_type: 'event_participation', requirement_value: 1, icon_emoji: '🎉' },
            { name: 'Big Appetite', description: 'Log 10+ hot dogs in a single entry', requirement_type: 'single_entry', requirement_value: 10, icon_emoji: '🤤' },
            { name: 'Ingredient Explorer', description: 'Log hot dogs with ingredients 5 times', requirement_type: 'ingredients_used', requirement_value: 5, icon_emoji: '🧪' }
        ];

        for (const achievement of achievements) {
            await new Promise((resolve, reject) => {
                this.db.run(
                    'INSERT OR IGNORE INTO achievements (name, description, requirement_type, requirement_value, icon_emoji) VALUES (?, ?, ?, ?, ?)',
                    [achievement.name, achievement.description, achievement.requirement_type, achievement.requirement_value, achievement.icon_emoji],
                    (err) => {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
        }

        console.log('Default achievements inserted');
    }

    getDatabase() {
        return this.db;
    }

    async close() {
        return new Promise((resolve) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        console.error('Error closing database:', err.message);
                    } else {
                        console.log('Database connection closed');
                    }
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }
}

module.exports = Database;