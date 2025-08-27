const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('recent')
        .setDescription('View recent hot dog activity in the server')
        .addIntegerOption(option =>
            option.setName('limit')
                .setDescription('Number of recent activities to show (1-25)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(25))
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Show recent activity for specific user only')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const limit = interaction.options.getInteger('limit') || 10;
            const targetUser = interaction.options.getUser('user');
            
            let recentLogs;
            let title;

            if (targetUser) {
                recentLogs = await db.getUserLogs(targetUser.id, limit);
                title = `🕒 Recent Activity - ${targetUser.displayName || targetUser.username}`;
            } else {
                recentLogs = await db.getRecentServerActivity(limit);
                title = '🕒 Recent Server Activity';
            }

            if (!recentLogs || recentLogs.length === 0) {
                const embed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle(title)
                    .setDescription(targetUser ? 
                        `${targetUser.displayName || targetUser.username} hasn't logged any hot dogs yet!` : 
                        'No recent activity found!')
                    .setTimestamp();

                return await interaction.reply({ embeds: [embed] });
            }

            const embed = new EmbedBuilder()
                .setColor('#4169E1')
                .setTitle(title)
                .setTimestamp();

            let description = '';
            
            for (const log of recentLogs) {
                const timestamp = `<t:${Math.floor(log.timestamp / 1000)}:R>`;
                const eventText = log.event_name ? ` (${log.event_name})` : '';
                const ingredientsText = log.ingredients ? ` with ${log.ingredients}` : '';
                const notesText = log.user_notes ? ` - *"${log.user_notes.substring(0, 50)}${log.user_notes.length > 50 ? '...' : ''}"*` : '';
                const photoText = log.photo_url ? ' 📸' : '';
                
                let userText = '';
                if (!targetUser) {
                    userText = `**${log.username}** `;
                }

                description += `${userText}logged **${log.count}** hot dog${log.count > 1 ? 's' : ''}${ingredientsText}${eventText}${photoText}${notesText} ${timestamp}\n`;
            }

            embed.setDescription(description);
            
            if (!targetUser) {
                embed.setFooter({ text: `Showing ${recentLogs.length} most recent activities` });
            }

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in recent command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching recent activity. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};