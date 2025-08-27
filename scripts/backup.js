const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

async function createBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, '..', 'backups');
    const dbPath = path.join(__dirname, '..', 'data', 'weeniehut.db');
    const backupPath = path.join(backupDir, `weeniehut-backup-${timestamp}.db`);

    // Create backup directory if it doesn't exist
    if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
    }

    // Check if database exists
    if (!fs.existsSync(dbPath)) {
        console.log('❌ Database file not found! Make sure the bot has been run at least once.');
        return;
    }

    try {
        // Simple file copy for SQLite backup
        fs.copyFileSync(dbPath, backupPath);
        console.log(`✅ Database backup created: ${backupPath}`);

        // Also create a JSON export for easier reading
        await createJSONExport(dbPath, path.join(backupDir, `weeniehut-export-${timestamp}.json`));

    } catch (error) {
        console.error('❌ Failed to create backup:', error);
    }
}

async function createJSONExport(dbPath, exportPath) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY);
        const exportData = {};

        // Export all tables
        const tables = ['users', 'hotdog_logs', 'events', 'achievements', 'user_achievements'];
        let completed = 0;

        tables.forEach(tableName => {
            db.all(`SELECT * FROM ${tableName}`, (err, rows) => {
                if (err) {
                    console.warn(`Warning: Could not export table ${tableName}:`, err.message);
                    exportData[tableName] = [];
                } else {
                    exportData[tableName] = rows;
                }

                completed++;
                if (completed === tables.length) {
                    // Add metadata
                    exportData._metadata = {
                        exportDate: new Date().toISOString(),
                        version: '1.0.0',
                        tableCount: tables.length
                    };

                    try {
                        fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 2));
                        console.log(`✅ JSON export created: ${exportPath}`);
                        db.close();
                        resolve();
                    } catch (writeError) {
                        console.error('❌ Failed to write JSON export:', writeError);
                        db.close();
                        reject(writeError);
                    }
                }
            });
        });
    });
}

// Run if called directly
if (require.main === module) {
    createBackup().catch(console.error);
}

module.exports = { createBackup, createJSONExport };