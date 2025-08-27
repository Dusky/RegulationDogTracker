const { SlashCommandBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('achievements')
        .setDescription('View all achievements and your progress')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to view achievements for (defaults to yourself)')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const userId = targetUser.id;
            const username = targetUser.displayName || targetUser.username;

            // Get all achievements
            const allAchievements = await db.getAllAchievements();
            
            // Get user achievements
            const userAchievements = await db.getUserAchievements(userId);

            // Create achievements embed
            const achievementsEmbed = EmbedUtils.createAchievementsListEmbed(allAchievements, userAchievements);
            
            if (targetUser.id !== interaction.user.id) {
                achievementsEmbed.setTitle(`🏆 ${username}'s Achievements`);
            }
            
            await interaction.reply({ embeds: [achievementsEmbed] });

        } catch (error) {
            console.error('Error in achievements command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching achievements. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};