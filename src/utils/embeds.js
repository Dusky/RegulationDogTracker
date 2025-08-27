const { EmbedBuilder } = require('discord.js');
const LevelSystem = require('./levels');

class EmbedUtils {
    static createProfileEmbed(user, userAchievements = []) {
        const levelTitle = LevelSystem.getLevelTitle(user.level);
        const xpProgress = LevelSystem.getXPProgress(user.xp);
        const progressBar = LevelSystem.createProgressBar(xpProgress.percentage);

        const embed = new EmbedBuilder()
            .setColor('#FF6B35')
            .setTitle(`🌭 ${user.username}'s Hot Dog Profile`)
            .addFields(
                {
                    name: '📊 Statistics',
                    value: [
                        `**Hot Dogs Consumed:** ${user.total_count}`,
                        `**Level:** ${user.level} (${levelTitle})`,
                        `**XP:** ${user.xp}`,
                        `**Current Streak:** ${user.streak_current} days`,
                        `**Best Streak:** ${user.streak_best} days`
                    ].join('\n'),
                    inline: true
                },
                {
                    name: '⚡ Level Progress',
                    value: [
                        `${progressBar} ${xpProgress.percentage}%`,
                        `${xpProgress.progressXP}/${xpProgress.neededXP} XP to level ${xpProgress.currentLevel + 1}`
                    ].join('\n'),
                    inline: false
                }
            )
            .setTimestamp()
            .setFooter({ text: `Member since ${new Date(user.join_date).toLocaleDateString()}` });

        if (userAchievements.length > 0) {
            const recentAchievements = userAchievements.slice(0, 5);
            const achievementText = recentAchievements
                .map(a => `${a.icon_emoji} ${a.name}`)
                .join('\n');
            
            embed.addFields({
                name: '🏆 Recent Achievements',
                value: achievementText || 'None yet!',
                inline: false
            });
        }

        return embed;
    }

    static createLeaderboardEmbed(users, timeframe = 'all') {
        const timeframeText = timeframe.charAt(0).toUpperCase() + timeframe.slice(1);
        
        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle(`🏆 Hot Dog Leaderboard - ${timeframeText}`)
            .setTimestamp();

        if (users.length === 0) {
            embed.setDescription('No users found!');
            return embed;
        }

        const leaderboardText = users.map((user, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const count = timeframe === 'all' ? user.total_count : user.period_count || 0;
            const levelTitle = LevelSystem.getLevelTitle(user.level);
            
            return `${medal} **${user.username}** - ${count} hot dogs (Lv.${user.level} ${levelTitle})`;
        }).join('\n');

        embed.setDescription(leaderboardText);
        return embed;
    }

    static createLogEmbed(user, count, ingredients, xpGained, event = null) {
        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🌭 Hot Dog Logged Successfully!')
            .addFields(
                {
                    name: '📝 Log Details',
                    value: [
                        `**User:** ${user.username}`,
                        `**Hot Dogs:** ${count}`,
                        `**XP Gained:** +${xpGained}`,
                        `**New Total:** ${user.total_count} hot dogs`,
                        `**New Level:** ${user.level} (${LevelSystem.getLevelTitle(user.level)})`
                    ].join('\n'),
                    inline: true
                }
            )
            .setTimestamp();

        if (ingredients) {
            embed.addFields({
                name: '🧅 Ingredients',
                value: ingredients,
                inline: true
            });
        }

        if (event) {
            embed.addFields({
                name: '🎉 Event Bonus',
                value: `${event.name} (${event.multiplier}x XP)`,
                inline: false
            });
            embed.setColor('#FF69B4');
        }

        return embed;
    }

    static createAchievementEmbed(achievements) {
        if (achievements.length === 0) return null;

        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🎉 Achievement Unlocked!')
            .setTimestamp();

        if (achievements.length === 1) {
            const achievement = achievements[0];
            embed.setDescription(`${achievement.icon_emoji} **${achievement.name}**\n${achievement.description}`);
        } else {
            const achievementText = achievements
                .map(a => `${a.icon_emoji} **${a.name}** - ${a.description}`)
                .join('\n');
            embed.setDescription(achievementText);
            embed.setTitle(`🎉 ${achievements.length} Achievements Unlocked!`);
        }

        return embed;
    }

    static createEventEmbed(event) {
        const embed = new EmbedBuilder()
            .setColor('#FF69B4')
            .setTitle(`🎉 ${event.name}`)
            .setDescription(event.description)
            .addFields(
                {
                    name: '⚡ Multiplier',
                    value: `${event.multiplier}x XP`,
                    inline: true
                },
                {
                    name: '📅 Duration',
                    value: `${new Date(event.start_date).toLocaleDateString()} - ${new Date(event.end_date).toLocaleDateString()}`,
                    inline: true
                },
                {
                    name: '🔥 Status',
                    value: event.active ? 'Active' : 'Ended',
                    inline: true
                }
            )
            .setTimestamp();

        return embed;
    }

    static createEventsListEmbed(events) {
        const embed = new EmbedBuilder()
            .setColor('#FF69B4')
            .setTitle('🎉 Server Events')
            .setTimestamp();

        if (events.length === 0) {
            embed.setDescription('No events currently active!');
            return embed;
        }

        const activeEvents = events.filter(e => e.active);
        const pastEvents = events.filter(e => !e.active);

        if (activeEvents.length > 0) {
            const activeText = activeEvents
                .map(e => `**${e.name}** (${e.multiplier}x) - ${e.description}`)
                .join('\n');
            embed.addFields({
                name: '🔥 Active Events',
                value: activeText,
                inline: false
            });
        }

        if (pastEvents.length > 0 && pastEvents.length <= 3) {
            const pastText = pastEvents
                .slice(0, 3)
                .map(e => `${e.name} (${e.multiplier}x)`)
                .join('\n');
            embed.addFields({
                name: '📜 Recent Past Events',
                value: pastText,
                inline: false
            });
        }

        return embed;
    }

    static createAchievementsListEmbed(allAchievements, userAchievements = []) {
        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🏆 All Achievements')
            .setTimestamp();

        const earnedIds = new Set(userAchievements.map(ua => ua.id));
        
        const achievementText = allAchievements.map(achievement => {
            const earned = earnedIds.has(achievement.id);
            const status = earned ? '✅' : '⬜';
            return `${status} ${achievement.icon_emoji} **${achievement.name}** - ${achievement.description}`;
        }).join('\n');

        embed.setDescription(achievementText);
        embed.addFields({
            name: '📊 Progress',
            value: `${userAchievements.length}/${allAchievements.length} achievements earned`,
            inline: false
        });

        return embed;
    }

    static createIngredientsEmbed(ingredientStats, username) {
        const embed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle(`🧅 ${username}'s Ingredient Stats`)
            .setTimestamp();

        if (ingredientStats.length === 0) {
            embed.setDescription('No ingredients tracked yet! Use `/hotdog <count> [ingredients]` to start tracking.');
            return embed;
        }

        const ingredientText = ingredientStats
            .slice(0, 15)
            .map((item, index) => `${index + 1}. **${item.ingredient}** - ${item.count} times`)
            .join('\n');

        embed.setDescription(ingredientText);
        embed.addFields({
            name: '📊 Total',
            value: `${ingredientStats.reduce((sum, item) => sum + item.count, 0)} hot dogs with ingredients logged`,
            inline: false
        });

        return embed;
    }

    static createErrorEmbed(message) {
        return new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('❌ Error')
            .setDescription(message)
            .setTimestamp();
    }

    static createSuccessEmbed(title, message) {
        return new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle(`✅ ${title}`)
            .setDescription(message)
            .setTimestamp();
    }

    static createServerStatsEmbed(stats) {
        return new EmbedBuilder()
            .setColor('#4169E1')
            .setTitle('📊 WeenieHutJr Server Statistics')
            .addFields(
                {
                    name: '🌭 Total Hot Dogs Consumed',
                    value: stats.totalHotdogs.toLocaleString(),
                    inline: true
                },
                {
                    name: '👥 Total Users',
                    value: stats.totalUsers.toLocaleString(),
                    inline: true
                },
                {
                    name: '📅 Hot Dogs Today',
                    value: stats.todayHotdogs.toLocaleString(),
                    inline: true
                }
            )
            .setTimestamp();
    }
}

module.exports = EmbedUtils;