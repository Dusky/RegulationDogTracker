const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all available commands and how to use the bot'),

    async execute(interaction, db) {
        try {
            const embed = new EmbedBuilder()
                .setColor('#4169E1')
                .setTitle('🌭 WeenieHutJr Bot Help')
                .setDescription('Track your hot dog consumption with gamification features!')
                .addFields(
                    {
                        name: '📝 Enhanced Logging',
                        value: [
                            '`/hotdog <count> [options]` - Log hot dogs with full tracking',
                            '• **ingredients:** Comma-separated ingredients',
                            '• **notes:** Personal notes about the meal',
                            '• **hotdog_info:** Brand, type, cooking method, etc.',
                            '• **photo:** Upload a photo of your hot dogs',
                            '• Each hot dog gets a unique ID for later recall!'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '📊 Stats & Progress',
                        value: [
                            '`/profile [@user]` - Complete user profile with achievements',
                            '`/streak [@user]` - Current and best streaks',
                            '`/ingredients [@user]` - Detailed ingredient usage stats',
                            '`/achievements [@user]` - All achievements and progress',
                            '`/favorites` - Manage your favorite ingredients',
                            '`/recent [user] [limit]` - View recent server activity'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '🏆 Competition & Community',
                        value: [
                            '`/leaderboard [timeframe]` - Individual rankings',
                            '`/teams` - Create, join, and manage teams',
                            '`/challenges` - View and participate in challenges',
                            '`/hotd` - Hot Dog of the Day specials',
                            '`/recall <hotdog_id>` - Recall specific hot dog details'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '🎮 Enhanced Gamification',
                        value: [
                            '• **Individual Hot Dog Tracking:** Each hot dog gets a unique ID',
                            '• **XP System:** Base 10 XP + event bonuses + HOTD bonuses',
                            '• **Levels & Titles:** Progress from "Newbie Nibbler" to "Hot Dog God"',
                            '• **Achievements:** 12+ unlockable badges with new team/photo achievements',
                            '• **Daily Challenges:** Admin-created daily/weekly challenges',
                            '• **Teams:** Compete as teams with shared goals',
                            '• **Hot Dog of the Day:** Special ingredients with bonus XP'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '⚙️ Admin Commands',
                        value: [
                            '`/admin set-count` / `/admin add-count` - Manage user counts',
                            '`/admin create-event` / `/admin end-event` - Manage XP events',
                            '`/admin reset-user` / `/admin server-stats` - User & server management',
                            '`/hotd set` - Set Hot Dog of the Day specials',
                            '`/challenges create` - Create daily/weekly challenges',
                            '`/teams sync-roles` - Auto-create teams from Discord roles'
                        ].join('\n'),
                        inline: false
                    },
                    {
                        name: '💡 Pro Tips',
                        value: [
                            '• Upload photos with your hot dogs for extra engagement',
                            '• Match Hot Dog of the Day ingredients for bonus XP',
                            '• Join or create teams for collaborative competition',
                            '• Participate in daily/weekly challenges for extra rewards',
                            '• Use `/recall` with hot dog IDs to revisit memorable meals',
                            '• Set your favorite ingredients with `/favorites set`'
                        ].join('\n'),
                        inline: false
                    }
                )
                .setFooter({ 
                    text: 'Need more help? Check the server for announcements or contact an admin!' 
                })
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in help command:', error);
            await interaction.reply({ 
                content: 'An error occurred while showing help. Please try again.',
                ephemeral: true 
            });
        }
    }
};