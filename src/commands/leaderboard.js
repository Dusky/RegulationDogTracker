const { SlashCommandBuilder } = require('discord.js');
const ValidationUtils = require('../utils/validation');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View hot dog consumption leaderboard')
        .addStringOption(option =>
            option.setName('timeframe')
                .setDescription('Timeframe for leaderboard')
                .setRequired(false)
                .addChoices(
                    { name: 'All Time', value: 'all' },
                    { name: 'Monthly', value: 'monthly' },
                    { name: 'Weekly', value: 'weekly' },
                    { name: 'Daily', value: 'daily' }
                ))
        .addIntegerOption(option =>
            option.setName('limit')
                .setDescription('Number of users to show (1-50)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(50)),

    async execute(interaction, db) {
        try {
            const timeframe = interaction.options.getString('timeframe') || 'all';
            const limit = interaction.options.getInteger('limit') || 10;

            // Validate inputs
            const timeframeValidation = ValidationUtils.validateTimeframe(timeframe);
            if (!timeframeValidation.valid) {
                const errorEmbed = EmbedUtils.createErrorEmbed(timeframeValidation.error);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            const limitValidation = ValidationUtils.validateLeaderboardLimit(limit);
            if (!limitValidation.valid) {
                const errorEmbed = EmbedUtils.createErrorEmbed(limitValidation.error);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Get leaderboard data
            const users = await db.getLeaderboard(limitValidation.value, timeframeValidation.value);

            // Create leaderboard embed
            const leaderboardEmbed = EmbedUtils.createLeaderboardEmbed(users, timeframeValidation.value);
            
            await interaction.reply({ embeds: [leaderboardEmbed] });

        } catch (error) {
            console.error('Error in leaderboard command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching the leaderboard. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};