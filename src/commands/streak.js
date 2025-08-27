const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('streak')
        .setDescription('View your current and best hot dog streaks')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to view streak for (defaults to yourself)')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const userId = targetUser.id;
            const username = targetUser.displayName || targetUser.username;

            // Get user data
            const user = await db.getUser(userId);
            if (!user) {
                const errorEmbed = EmbedUtils.createErrorEmbed(
                    targetUser.id === interaction.user.id 
                        ? 'You haven\'t logged any hot dogs yet! Use `/hotdog` to get started.'
                        : `${username} hasn't logged any hot dogs yet!`
                );
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Calculate days since last hot dog
            const now = Date.now();
            const oneDayMs = 24 * 60 * 60 * 1000;
            const daysSinceLastLog = Math.floor((now - user.last_hotdog_date) / oneDayMs);

            let streakStatus = '';
            if (daysSinceLastLog === 0) {
                streakStatus = '🔥 Active streak! Keep it going!';
            } else if (daysSinceLastLog === 1) {
                streakStatus = '⚠️ Log a hot dog today to continue your streak!';
            } else {
                streakStatus = '💔 Streak broken! Start a new one by logging hot dogs daily.';
            }

            const embed = new EmbedBuilder()
                .setColor('#FF6B35')
                .setTitle(`🔥 ${username}'s Streak Stats`)
                .addFields(
                    {
                        name: '📅 Current Streak',
                        value: `${user.streak_current} days`,
                        inline: true
                    },
                    {
                        name: '🏆 Best Streak',
                        value: `${user.streak_best} days`,
                        inline: true
                    },
                    {
                        name: '⏰ Last Hot Dog',
                        value: user.last_hotdog_date > 0 
                            ? `<t:${Math.floor(user.last_hotdog_date / 1000)}:R>`
                            : 'Never',
                        inline: true
                    },
                    {
                        name: '📊 Status',
                        value: streakStatus,
                        inline: false
                    }
                )
                .setTimestamp();

            // Add streak motivation
            if (user.streak_current >= 7) {
                embed.addFields({
                    name: '🎉 Amazing!',
                    value: 'You\'re on fire! Keep that streak alive!',
                    inline: false
                });
            } else if (user.streak_current >= 3) {
                embed.addFields({
                    name: '👍 Good job!',
                    value: 'You\'re building a solid habit!',
                    inline: false
                });
            }
            
            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in streak command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching streak information. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};