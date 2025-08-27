const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const ValidationUtils = require('../utils/validation');
const EmbedUtils = require('../utils/embeds');
const LevelSystem = require('../utils/levels');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('Admin commands for managing the hot dog bot')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('set-count')
                .setDescription('Set a user\'s total hot dog count')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to modify')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('amount')
                        .setDescription('New total count')
                        .setRequired(true)
                        .setMinValue(0)
                        .setMaxValue(100000)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('add-count')
                .setDescription('Add or subtract from a user\'s hot dog count')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to modify')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to add (use negative to subtract)')
                        .setRequired(true)
                        .setMinValue(-10000)
                        .setMaxValue(10000)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('create-event')
                .setDescription('Create a new timed event')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Event name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Event description')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('duration_days')
                        .setDescription('Event duration in days')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(365))
                .addNumberOption(option =>
                    option.setName('multiplier')
                        .setDescription('XP multiplier for the event')
                        .setRequired(true)
                        .setMinValue(0.1)
                        .setMaxValue(10.0)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('end-event')
                .setDescription('End an active event')
                .addStringOption(option =>
                    option.setName('event_name')
                        .setDescription('Name of the event to end')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('reset-user')
                .setDescription('Reset a user\'s data (WARNING: Cannot be undone!)')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to reset')
                        .setRequired(true))
                .addBooleanOption(option =>
                    option.setName('confirm')
                        .setDescription('Confirm you want to reset this user\'s data')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('server-stats')
                .setDescription('View detailed server statistics')),

    async execute(interaction, db) {
        try {
            const subcommand = interaction.options.getSubcommand();

            switch (subcommand) {
                case 'set-count':
                    await handleSetCount(interaction, db);
                    break;
                case 'add-count':
                    await handleAddCount(interaction, db);
                    break;
                case 'create-event':
                    await handleCreateEvent(interaction, db);
                    break;
                case 'end-event':
                    await handleEndEvent(interaction, db);
                    break;
                case 'reset-user':
                    await handleResetUser(interaction, db);
                    break;
                case 'server-stats':
                    await handleServerStats(interaction, db);
                    break;
                default:
                    const errorEmbed = EmbedUtils.createErrorEmbed('Unknown admin command!');
                    await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

        } catch (error) {
            console.error('Error in admin command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while executing the admin command. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

async function handleSetCount(interaction, db) {
    const targetUser = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    const userId = targetUser.id;
    const username = targetUser.displayName || targetUser.username;

    // Ensure user exists
    let user = await db.getUser(userId);
    if (!user) {
        user = await db.createUser(userId, username);
    }

    // Calculate new XP and level based on new count
    const newXp = amount * 10;
    const newLevel = LevelSystem.getLevelFromXP(newXp);

    // Update user
    await db.updateUser(userId, {
        total_count: amount,
        xp: newXp,
        level: newLevel
    });

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Count Updated',
        `Set ${username}'s hot dog count to ${amount} (Level ${newLevel})`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleAddCount(interaction, db) {
    const targetUser = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    const userId = targetUser.id;
    const username = targetUser.displayName || targetUser.username;

    // Validate amount
    const validation = ValidationUtils.validateUserCountModification(amount);
    if (!validation.valid) {
        const errorEmbed = EmbedUtils.createErrorEmbed(validation.error);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Ensure user exists
    let user = await db.getUser(userId);
    if (!user) {
        user = await db.createUser(userId, username);
    }

    // Calculate new values
    const newCount = Math.max(0, user.total_count + amount);
    const newXp = newCount * 10;
    const newLevel = LevelSystem.getLevelFromXP(newXp);

    // Update user
    await db.updateUser(userId, {
        total_count: newCount,
        xp: newXp,
        level: newLevel
    });

    const action = amount > 0 ? 'Added' : 'Subtracted';
    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Count Modified',
        `${action} ${Math.abs(amount)} hot dogs ${amount > 0 ? 'to' : 'from'} ${username}. New total: ${newCount} (Level ${newLevel})`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleCreateEvent(interaction, db) {
    const name = interaction.options.getString('name');
    const description = interaction.options.getString('description');
    const durationDays = interaction.options.getInteger('duration_days');
    const multiplier = interaction.options.getNumber('multiplier');

    // Validate inputs
    const nameValidation = ValidationUtils.validateEventName(name);
    if (!nameValidation.valid) {
        const errorEmbed = EmbedUtils.createErrorEmbed(nameValidation.error);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const descValidation = ValidationUtils.validateEventDescription(description);
    if (!descValidation.valid) {
        const errorEmbed = EmbedUtils.createErrorEmbed(descValidation.error);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if event name already exists
    const existingEvents = await db.getAllEvents();
    if (existingEvents.some(e => e.name.toLowerCase() === name.toLowerCase())) {
        const errorEmbed = EmbedUtils.createErrorEmbed('An event with this name already exists!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if there's already an active event
    const activeEvent = await db.getActiveEvent();
    if (activeEvent) {
        const errorEmbed = EmbedUtils.createErrorEmbed(`There's already an active event: "${activeEvent.name}". End it first before creating a new one.`);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Create event
    await db.createEvent(nameValidation.value, descValidation.value, durationDays, multiplier);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Event Created',
        `Created event "${nameValidation.value}" with ${multiplier}x multiplier for ${durationDays} days!`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleEndEvent(interaction, db) {
    const eventName = interaction.options.getString('event_name');

    // Find the event
    const events = await db.getAllEvents();
    const event = events.find(e => e.name.toLowerCase() === eventName.toLowerCase() && e.active);

    if (!event) {
        const errorEmbed = EmbedUtils.createErrorEmbed('No active event found with that name!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // End the event
    await db.endEvent(event.name);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Event Ended',
        `Successfully ended event "${event.name}"`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleResetUser(interaction, db) {
    const targetUser = interaction.options.getUser('user');
    const confirm = interaction.options.getBoolean('confirm');
    const userId = targetUser.id;
    const username = targetUser.displayName || targetUser.username;

    if (!confirm) {
        const errorEmbed = EmbedUtils.createErrorEmbed('You must confirm the reset by setting the confirm option to True!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if user exists
    const user = await db.getUser(userId);
    if (!user) {
        const errorEmbed = EmbedUtils.createErrorEmbed(`${username} doesn't have any data to reset!`);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Delete user data (this will cascade to related tables)
    await db.run('DELETE FROM user_achievements WHERE user_id = ?', [userId]);
    await db.run('DELETE FROM hotdog_logs WHERE user_id = ?', [userId]);
    await db.run('DELETE FROM users WHERE discord_id = ?', [userId]);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'User Reset',
        `Successfully reset all data for ${username}. Their stats, logs, and achievements have been deleted.`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleServerStats(interaction, db) {
    const stats = await db.getServerStats();
    const serverStatsEmbed = EmbedUtils.createServerStatsEmbed(stats);
    
    // Add additional stats
    const weekStart = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const monthStart = Date.now() - (30 * 24 * 60 * 60 * 1000);
    
    const weeklyStats = await db.get('SELECT SUM(count) as total FROM hotdog_logs WHERE timestamp >= ?', [weekStart]);
    const monthlyStats = await db.get('SELECT SUM(count) as total FROM hotdog_logs WHERE timestamp >= ?', [monthStart]);
    const topUser = await db.get('SELECT username, total_count FROM users ORDER BY total_count DESC LIMIT 1');

    serverStatsEmbed.addFields(
        {
            name: '📅 This Week',
            value: (weeklyStats.total || 0).toLocaleString(),
            inline: true
        },
        {
            name: '📅 This Month',
            value: (monthlyStats.total || 0).toLocaleString(),
            inline: true
        },
        {
            name: '👑 Top Consumer',
            value: topUser ? `${topUser.username} (${topUser.total_count})` : 'None',
            inline: true
        }
    );

    await interaction.reply({ embeds: [serverStatsEmbed] });
}