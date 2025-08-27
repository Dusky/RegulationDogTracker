const { SlashCommandBuilder } = require('discord.js');
const ValidationUtils = require('../utils/validation');
const EmbedUtils = require('../utils/embeds');
const LevelSystem = require('../utils/levels');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hotdog')
        .setDescription('Log hot dogs you\'ve consumed')
        .addIntegerOption(option =>
            option.setName('count')
                .setDescription('Number of hot dogs consumed')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(1000))
        .addStringOption(option =>
            option.setName('ingredients')
                .setDescription('Ingredients used (comma-separated)')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const count = interaction.options.getInteger('count');
            const ingredients = interaction.options.getString('ingredients');
            const userId = interaction.user.id;
            const username = interaction.user.displayName || interaction.user.username;

            // Validate inputs
            const countValidation = ValidationUtils.validateHotdogCount(count);
            if (!countValidation.valid) {
                const errorEmbed = EmbedUtils.createErrorEmbed(countValidation.error);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            const ingredientsValidation = ValidationUtils.validateIngredients(ingredients);
            if (!ingredientsValidation.valid) {
                const errorEmbed = EmbedUtils.createErrorEmbed(ingredientsValidation.error);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Ensure user exists
            let user = await db.getUser(userId);
            if (!user) {
                user = await db.createUser(userId, username);
            }

            // Check for active event
            const activeEvent = await db.getActiveEvent();
            const eventId = activeEvent ? activeEvent.id : null;

            // Log the hot dogs
            await db.logHotdogs(userId, countValidation.value, ingredientsValidation.value, eventId);
            
            // Get updated user data
            user = await db.getUser(userId);
            
            // Calculate XP gained
            const multiplier = activeEvent ? activeEvent.multiplier : 1.0;
            const xpGained = LevelSystem.getXPFromCount(countValidation.value, multiplier);

            // Check for new achievements
            const newAchievements = await db.checkAndAwardAchievements(userId);

            // Create response embed
            const logEmbed = EmbedUtils.createLogEmbed(
                user, 
                countValidation.value, 
                ingredientsValidation.value, 
                xpGained, 
                activeEvent
            );

            const embeds = [logEmbed];

            // Add achievement embed if any new achievements
            if (newAchievements.length > 0) {
                const achievementEmbed = EmbedUtils.createAchievementEmbed(newAchievements);
                if (achievementEmbed) {
                    embeds.push(achievementEmbed);
                }
            }

            await interaction.reply({ embeds });

        } catch (error) {
            console.error('Error in hotdog command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while logging your hot dogs. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};