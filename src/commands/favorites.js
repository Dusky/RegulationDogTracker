const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('favorites')
        .setDescription('View and manage your favorite hot dog ingredients')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View your favorite ingredients based on usage')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view favorites for (defaults to yourself)')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Manually set your favorite ingredients')
                .addStringOption(option =>
                    option.setName('ingredients')
                        .setDescription('Your favorite ingredients (comma-separated)')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('suggestions')
                .setDescription('Get suggestions for new ingredients to try'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('stats')
                .setDescription('View detailed ingredient usage statistics')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view stats for (defaults to yourself)')
                        .setRequired(false))),

    async execute(interaction, db) {
        try {
            const subcommand = interaction.options.getSubcommand();

            switch (subcommand) {
                case 'view':
                    await handleViewFavorites(interaction, db);
                    break;
                case 'set':
                    await handleSetFavorites(interaction, db);
                    break;
                case 'suggestions':
                    await handleSuggestions(interaction, db);
                    break;
                case 'stats':
                    await handleIngredientStats(interaction, db);
                    break;
            }

        } catch (error) {
            console.error('Error in favorites command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while processing favorites. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

async function handleViewFavorites(interaction, db) {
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

    // Get favorites (manual or calculated from usage)
    let favorites = [];
    if (user.favorite_ingredients) {
        try {
            favorites = JSON.parse(user.favorite_ingredients);
        } catch (e) {
            console.error('Error parsing favorite ingredients:', e);
        }
    }

    // If no manual favorites set, calculate from usage
    if (favorites.length === 0) {
        const ingredientStats = await db.getIngredientStats(userId);
        favorites = ingredientStats.slice(0, 5).map(stat => stat.ingredient);
    }

    const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle(`🧅 ${username}'s Favorite Ingredients`)
        .setTimestamp();

    if (favorites.length === 0) {
        embed.setDescription('No favorite ingredients yet! Log some hot dogs with ingredients to see your favorites.');
    } else {
        const favoritesText = favorites
            .slice(0, 10)
            .map((ingredient, index) => `${index + 1}. ${ingredient}`)
            .join('\n');
        
        embed.setDescription(favoritesText);
        
        if (user.favorite_ingredients) {
            embed.setFooter({ text: 'Manually set favorites - use /favorites set to change' });
        } else {
            embed.setFooter({ text: 'Based on usage frequency - use /favorites set to customize' });
        }
    }

    await interaction.reply({ embeds: [embed] });
}

async function handleSetFavorites(interaction, db) {
    const ingredients = interaction.options.getString('ingredients');
    const userId = interaction.user.id;
    const username = interaction.user.displayName || interaction.user.username;

    // Validate ingredients
    if (ingredients.length > 500) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Ingredients list must be 500 characters or less!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Parse and validate ingredients list
    const ingredientList = ingredients.split(',')
        .map(ingredient => ingredient.trim().toLowerCase())
        .filter(ingredient => ingredient.length > 0);

    if (ingredientList.length === 0) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Please provide at least one ingredient!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    if (ingredientList.length > 20) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Maximum 20 favorite ingredients allowed!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Ensure user exists
    let user = await db.getUser(userId);
    if (!user) {
        user = await db.createUser(userId, username);
    }

    // Update user's favorite ingredients
    await db.updateUser(userId, {
        favorite_ingredients: JSON.stringify(ingredientList)
    });

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Favorites Updated!',
        `Set your ${ingredientList.length} favorite ingredients: ${ingredientList.slice(0, 5).join(', ')}${ingredientList.length > 5 ? '...' : ''}`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleSuggestions(interaction, db) {
    const userId = interaction.user.id;

    // Get user's current favorites and usage
    const user = await db.getUser(userId);
    const ingredientStats = await db.getIngredientStats(userId);
    
    let userIngredients = ingredientStats.map(stat => stat.ingredient.toLowerCase());
    
    // Get popular ingredients from other users
    const popularIngredients = await db.getPopularIngredients(20);
    
    // Filter out ingredients the user already uses frequently
    const suggestions = popularIngredients
        .filter(ingredient => !userIngredients.includes(ingredient.ingredient.toLowerCase()))
        .slice(0, 10);

    const embed = new EmbedBuilder()
        .setColor('#4169E1')
        .setTitle('🔍 Ingredient Suggestions')
        .setTimestamp();

    if (suggestions.length === 0) {
        embed.setDescription('You\'re already using all the popular ingredients! Try experimenting with your own combinations.');
    } else {
        const suggestionsText = suggestions
            .map((item, index) => `${index + 1}. **${item.ingredient}** - used by ${item.user_count} users`)
            .join('\n');
        
        embed.setDescription('Popular ingredients you haven\'t tried yet:\n\n' + suggestionsText);
        embed.addFields({
            name: '💡 Tip',
            value: 'Try these ingredients in your next hot dog log to discover new favorites!',
            inline: false
        });
    }

    await interaction.reply({ embeds: [embed] });
}

async function handleIngredientStats(interaction, db) {
    const targetUser = interaction.options.getUser('user') || interaction.user;
    const userId = targetUser.id;
    const username = targetUser.displayName || targetUser.username;

    // Get detailed ingredient statistics
    const ingredientStats = await db.getIngredientStats(userId);
    const totalLogs = await db.getUserLogsWithIngredients(userId);
    const uniqueIngredients = ingredientStats.length;
    const totalUsage = ingredientStats.reduce((sum, stat) => sum + stat.count, 0);

    if (ingredientStats.length === 0) {
        const errorEmbed = EmbedUtils.createErrorEmbed(
            targetUser.id === interaction.user.id 
                ? 'You haven\'t used any ingredients yet! Try logging hot dogs with ingredients.'
                : `${username} hasn't used any ingredients yet!`
        );
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle(`📊 ${username}'s Ingredient Statistics`)
        .addFields(
            {
                name: '📈 Overview',
                value: [
                    `**Unique Ingredients Used:** ${uniqueIngredients}`,
                    `**Total Ingredient Instances:** ${totalUsage}`,
                    `**Hot Dogs with Ingredients:** ${totalLogs.total || 0}`,
                    `**Average Ingredients per Log:** ${totalLogs.total ? (totalUsage / totalLogs.total).toFixed(1) : 0}`
                ].join('\n'),
                inline: false
            }
        )
        .setTimestamp();

    // Top ingredients
    const topIngredients = ingredientStats
        .slice(0, 10)
        .map((item, index) => {
            const percentage = ((item.count / totalUsage) * 100).toFixed(1);
            return `${index + 1}. **${item.ingredient}** - ${item.count} times (${percentage}%)`;
        })
        .join('\n');

    embed.addFields({
        name: '🏆 Most Used Ingredients',
        value: topIngredients,
        inline: false
    });

    // Recent discoveries (ingredients used only 1-2 times)
    const recentDiscoveries = ingredientStats
        .filter(item => item.count <= 2)
        .slice(0, 5);

    if (recentDiscoveries.length > 0) {
        const discoveryText = recentDiscoveries
            .map(item => `• ${item.ingredient}`)
            .join('\n');
        
        embed.addFields({
            name: '🔍 Recent Discoveries',
            value: discoveryText,
            inline: false
        });
    }

    await interaction.reply({ embeds: [embed] });
}