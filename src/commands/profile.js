const { SlashCommandBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('View user profile with stats, level, and achievements')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to view profile for (defaults to yourself)')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const userId = targetUser.id;
            const username = targetUser.displayName || targetUser.username;

            // Get user data
            let user = await db.getUser(userId);
            if (!user) {
                if (targetUser.id === interaction.user.id) {
                    // Create profile for the requesting user
                    user = await db.createUser(userId, username);
                } else {
                    // Target user doesn't have a profile
                    const errorEmbed = EmbedUtils.createErrorEmbed(`${username} hasn't logged any hot dogs yet!`);
                    return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
                }
            }

            // Get user achievements
            const userAchievements = await db.getUserAchievements(userId);

            // Create profile embed
            const profileEmbed = EmbedUtils.createProfileEmbed(user, userAchievements);
            
            await interaction.reply({ embeds: [profileEmbed] });

        } catch (error) {
            console.error('Error in profile command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching the profile. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};