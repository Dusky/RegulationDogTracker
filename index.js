const { Client, Collection, GatewayIntentBits, Events } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Import database classes
const Database = require('./src/database/init');
const DatabaseOperations = require('./src/database/operations');

// Create Discord client
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

// Initialize database
let db;
let dbOps;

async function initializeDatabase() {
    try {
        db = new Database();
        await db.initialize();
        dbOps = new DatabaseOperations(db);
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
}

// Load commands
client.commands = new Collection();
const commandsPath = path.join(__dirname, 'src', 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        console.log(`Loaded command: ${command.data.name}`);
    } else {
        console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

// Event listeners
client.once(Events.ClientReady, readyClient => {
    console.log(`✅ WeenieHutJr is online! Logged in as ${readyClient.user.tag}`);
    console.log(`🌭 Ready to track hot dog consumption in ${client.guilds.cache.size} servers!`);
});

client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }

    try {
        console.log(`🔧 Executing command: ${interaction.commandName} by ${interaction.user.tag}`);
        await command.execute(interaction, dbOps);
    } catch (error) {
        console.error(`❌ Error executing command ${interaction.commandName}:`, error);
        
        const errorMessage = { 
            content: 'There was an error while executing this command! Please try again later.', 
            ephemeral: true 
        };
        
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errorMessage);
        } else {
            await interaction.reply(errorMessage);
        }
    }
});

// Error handling
client.on(Events.Error, error => {
    console.error('Discord client error:', error);
});

process.on('unhandledRejection', error => {
    console.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', error => {
    console.error('Uncaught exception:', error);
    process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('🛑 Received SIGINT. Gracefully shutting down...');
    client.destroy();
    if (db) {
        await db.close();
    }
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('🛑 Received SIGTERM. Gracefully shutting down...');
    client.destroy();
    if (db) {
        await db.close();
    }
    process.exit(0);
});

// Automatic event cleanup (remove expired events)
async function cleanupExpiredEvents() {
    try {
        const now = Date.now();
        await dbOps.run('UPDATE events SET active = 0 WHERE end_date <= ? AND active = 1', [now]);
    } catch (error) {
        console.error('Error cleaning up expired events:', error);
    }
}

// Initialize and start bot
async function startBot() {
    try {
        // Initialize database first
        await initializeDatabase();
        
        // Set up periodic cleanup (every hour)
        setInterval(cleanupExpiredEvents, 60 * 60 * 1000);
        
        // Login to Discord
        await client.login(process.env.DISCORD_TOKEN);
        
    } catch (error) {
        console.error('Failed to start bot:', error);
        process.exit(1);
    }
}

startBot();