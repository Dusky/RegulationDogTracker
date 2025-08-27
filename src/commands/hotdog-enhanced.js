const { SlashCommandBuilder, AttachmentBuilder } = require('discord.js');
const ValidationUtils = require('../utils/validation');
const EmbedUtils = require('../utils/embeds');
const LevelSystem = require('../utils/levels');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hotdog')
        .setDescription('Log hot dogs you\'ve consumed with detailed tracking')
        .addIntegerOption(option =>
            option.setName('count')
                .setDescription('Number of hot dogs consumed')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(100))
        .addStringOption(option =>
            option.setName('ingredients')
                .setDescription('Ingredients used (comma-separated)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('notes')
                .setDescription('Personal notes about this meal')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('hotdog_info')
                .setDescription('Detailed info about the hot dogs (brand, type, cooking method, etc.)')
                .setRequired(false))
        .addAttachmentOption(option =>
            option.setName('photo')
                .setDescription('Photo of your hot dog meal')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const count = interaction.options.getInteger('count');
            const ingredients = interaction.options.getString('ingredients');
            const notes = interaction.options.getString('notes');
            const hotdogInfo = interaction.options.getString('hotdog_info');
            const photo = interaction.options.getAttachment('photo');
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

            // Validate photo if provided
            let photoUrl = null;
            if (photo) {
                const photoValidation = validatePhoto(photo);
                if (!photoValidation.valid) {
                    const errorEmbed = EmbedUtils.createErrorEmbed(photoValidation.error);
                    return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
                }
                photoUrl = photo.url;
            }

            // Validate notes and hotdog info
            const notesValidation = ValidationUtils.validateNotes(notes);
            if (!notesValidation.valid) {
                const errorEmbed = EmbedUtils.createErrorEmbed(notesValidation.error);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            const infoValidation = ValidationUtils.validateHotdogInfo(hotdogInfo);
            if (!infoValidation.valid) {
                const errorEmbed = EmbedUtils.createErrorEmbed(infoValidation.error);
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Ensure user exists
            let user = await db.getUser(userId);
            if (!user) {
                user = await db.createUser(userId, username);
            }

            // Check for active event and HOTD
            const activeEvent = await db.getActiveEvent();
            const hotdogOfTheDay = await db.getHotdogOfTheDay();
            const eventId = activeEvent ? activeEvent.id : null;

            // Check if ingredients match HOTD for bonus
            let hotdBonus = 0;
            let matchesHOTD = false;
            if (hotdogOfTheDay && ingredientsValidation.value) {
                matchesHOTD = checkHOTDMatch(ingredientsValidation.value, hotdogOfTheDay.featured_ingredients);
                if (matchesHOTD) {
                    hotdBonus = hotdogOfTheDay.xp_bonus;
                }
            }

            // Log the hot dogs and create individual hot dog records
            const logResult = await db.logHotdogsEnhanced(
                userId, 
                countValidation.value, 
                ingredientsValidation.value, 
                notesValidation.value,
                infoValidation.value,
                photoUrl,
                eventId,
                hotdBonus
            );
            
            // Get updated user data
            user = await db.getUser(userId);
            
            // Calculate XP gained
            const baseMultiplier = activeEvent ? activeEvent.multiplier : 1.0;
            const xpGained = LevelSystem.getXPFromCount(countValidation.value, baseMultiplier) + hotdBonus;

            // Check for new achievements
            const newAchievements = await db.checkAndAwardAchievements(userId);

            // Update favorite ingredients
            if (ingredientsValidation.value) {
                await db.updateFavoriteIngredients(userId, ingredientsValidation.value);
            }

            // Check challenge progress
            const challengeProgress = await db.updateChallengeProgress(userId, 'count', countValidation.value);

            // Create response embed
            const logEmbed = EmbedUtils.createEnhancedLogEmbed(
                user, 
                countValidation.value, 
                ingredientsValidation.value,
                notesValidation.value,
                infoValidation.value,
                xpGained, 
                activeEvent,
                hotdogOfTheDay,
                matchesHOTD,
                logResult.hotdogIds,
                photoUrl
            );

            const embeds = [logEmbed];

            // Add achievement embed if any new achievements
            if (newAchievements.length > 0) {
                const achievementEmbed = EmbedUtils.createAchievementEmbed(newAchievements);
                if (achievementEmbed) {
                    embeds.push(achievementEmbed);
                }
            }

            // Add challenge progress embed if applicable
            if (challengeProgress.length > 0) {
                const challengeEmbed = EmbedUtils.createChallengeProgressEmbed(challengeProgress);
                if (challengeEmbed) {
                    embeds.push(challengeEmbed);
                }
            }

            await interaction.reply({ embeds });

        } catch (error) {
            console.error('Error in enhanced hotdog command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while logging your hot dogs. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

function validatePhoto(photo) {
    // Check file size (max 8MB)
    if (photo.size > 8 * 1024 * 1024) {
        return { valid: false, error: 'Photo must be smaller than 8MB!' };
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(photo.contentType)) {
        return { valid: false, error: 'Photo must be JPEG, PNG, GIF, or WebP format!' };
    }

    return { valid: true };
}

function checkHOTDMatch(userIngredients, hotdIngredients) {
    const userList = userIngredients.toLowerCase().split(',').map(i => i.trim());
    const hotdList = hotdIngredients.toLowerCase().split(',').map(i => i.trim());
    
    // Check if user included at least half of the HOTD ingredients
    const matches = hotdList.filter(ingredient => 
        userList.some(userIng => userIng.includes(ingredient) || ingredient.includes(userIng))
    );
    
    return matches.length >= Math.ceil(hotdList.length / 2);
}