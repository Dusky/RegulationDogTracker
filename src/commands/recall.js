const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('recall')
        .setDescription('Recall detailed information about a specific hot dog by ID')
        .addStringOption(option =>
            option.setName('hotdog_id')
                .setDescription('Hot dog ID (format: YYYYMMDD-USERID-LOGID-INDEX)')
                .setRequired(true))
        .addBooleanOption(option =>
            option.setName('show_photo')
                .setDescription('Show the photo if available')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const hotdogId = interaction.options.getString('hotdog_id');
            const showPhoto = interaction.options.getBoolean('show_photo') || false;

            // Validate hotdog ID format
            if (!isValidHotdogId(hotdogId)) {
                const errorEmbed = EmbedUtils.createErrorEmbed(
                    'Invalid Hot Dog ID format! Expected format: YYYYMMDD-USERID-LOGID-INDEX\nExample: 20241201-123456789-1-2'
                );
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Get hot dog details
            const hotdog = await db.getIndividualHotdog(hotdogId);

            if (!hotdog) {
                const errorEmbed = EmbedUtils.createErrorEmbed('Hot dog not found! Please check the ID and try again.');
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Check if user can view this hot dog (privacy check)
            const canView = await canUserViewHotdog(interaction, hotdog, db);
            if (!canView.allowed) {
                const errorEmbed = EmbedUtils.createErrorEmbed(canView.reason);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Create detailed embed
            const embed = new EmbedBuilder()
                .setColor('#FF6B35')
                .setTitle(`🌭 Hot Dog Details - ${hotdogId}`)
                .addFields(
                    {
                        name: '👤 Consumer',
                        value: hotdog.username,
                        inline: true
                    },
                    {
                        name: '📅 Consumed',
                        value: `<t:${Math.floor(hotdog.timestamp / 1000)}:F>`,
                        inline: true
                    },
                    {
                        name: '📍 Position in Meal',
                        value: `Hot dog #${hotdog.hotdog_index} of ${hotdog.total_count_in_log}`,
                        inline: true
                    }
                )
                .setTimestamp(hotdog.timestamp);

            if (hotdog.ingredients) {
                embed.addFields({
                    name: '🧅 Ingredients',
                    value: hotdog.ingredients,
                    inline: false
                });
            }

            if (hotdog.hotdog_info) {
                embed.addFields({
                    name: 'ℹ️ Hot Dog Info',
                    value: hotdog.hotdog_info,
                    inline: false
                });
            }

            if (hotdog.notes) {
                embed.addFields({
                    name: '📝 Personal Notes',
                    value: hotdog.notes,
                    inline: false
                });
            }

            if (hotdog.log_notes) {
                embed.addFields({
                    name: '📝 Meal Notes',
                    value: hotdog.log_notes,
                    inline: false
                });
            }

            if (hotdog.event_name) {
                embed.addFields({
                    name: '🎉 Event',
                    value: `${hotdog.event_name} (${hotdog.event_multiplier}x XP)`,
                    inline: true
                });
            }

            if (hotdog.xp_earned) {
                embed.addFields({
                    name: '⚡ XP Earned',
                    value: `${hotdog.xp_earned} XP`,
                    inline: true
                });
            }

            // Add photo if requested and available
            if (showPhoto && hotdog.photo_url) {
                embed.setImage(hotdog.photo_url);
                embed.addFields({
                    name: '📸 Photo',
                    value: 'Photo attached above',
                    inline: false
                });
            } else if (hotdog.photo_url) {
                embed.addFields({
                    name: '📸 Photo Available',
                    value: 'Use `show_photo:True` to display the photo',
                    inline: false
                });
            }

            // Add related hot dogs from same meal
            if (hotdog.total_count_in_log > 1) {
                const relatedIds = await db.getRelatedHotdogIds(hotdog.log_id, hotdogId);
                if (relatedIds.length > 0) {
                    const relatedText = relatedIds.slice(0, 5).join('\n');
                    embed.addFields({
                        name: '🔗 Other Hot Dogs from Same Meal',
                        value: relatedText,
                        inline: false
                    });
                }
            }

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in recall command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while recalling the hot dog. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

function isValidHotdogId(id) {
    // Format: YYYYMMDD-USERID-LOGID-INDEX
    const pattern = /^\d{8}-\d{17,19}-\d+-\d+$/;
    return pattern.test(id);
}

async function canUserViewHotdog(interaction, hotdog, db) {
    const userId = interaction.user.id;
    
    // Users can always view their own hot dogs
    if (hotdog.user_id === userId) {
        return { allowed: true };
    }
    
    // Admins can view any hot dog
    if (interaction.member.permissions.has('Administrator')) {
        return { allowed: true };
    }
    
    // Check if they're on the same team (if teams are enabled)
    const userTeam = await db.getUserTeam(userId);
    const hotdogUserTeam = await db.getUserTeam(hotdog.user_id);
    
    if (userTeam && hotdogUserTeam && userTeam.id === hotdogUserTeam.id) {
        return { allowed: true };
    }
    
    // Otherwise, only public info is available
    return { 
        allowed: false, 
        reason: 'You can only recall your own hot dogs, unless you\'re an admin or on the same team!' 
    };
}