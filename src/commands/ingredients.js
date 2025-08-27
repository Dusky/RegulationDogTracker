const { SlashCommandBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ingredients')
        .setDescription('View your ingredient statistics')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to view ingredients for (defaults to yourself)')
                .setRequired(false)),

    async execute(interaction, db) {
        try {
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const userId = targetUser.id;
            const username = targetUser.displayName || targetUser.username;

            // Check if user exists
            const user = await db.getUser(userId);
            if (!user) {
                const errorEmbed = EmbedUtils.createErrorEmbed(
                    targetUser.id === interaction.user.id 
                        ? 'You haven\'t logged any hot dogs yet! Use `/hotdog` to get started.'
                        : `${username} hasn't logged any hot dogs yet!`
                );
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            // Get ingredient statistics
            const ingredientStats = await db.getIngredientStats(userId);

            // Create ingredients embed
            const ingredientsEmbed = EmbedUtils.createIngredientsEmbed(ingredientStats, username);
            
            await interaction.reply({ embeds: [ingredientsEmbed] });

        } catch (error) {
            console.error('Error in ingredients command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching ingredient statistics. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};