const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hotd')
        .setDescription('View or set the Hot Dog of the Day')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View today\'s Hot Dog of the Day'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Set today\'s Hot Dog of the Day (Admin only)')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Name of the hot dog special')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Description of the hot dog')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('ingredients')
                        .setDescription('Featured ingredients (comma-separated)')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('xp_bonus')
                        .setDescription('Bonus XP for using these ingredients')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(100))),

    async execute(interaction, db) {
        try {
            const subcommand = interaction.options.getSubcommand();

            if (subcommand === 'view') {
                await handleViewHOTD(interaction, db);
            } else if (subcommand === 'set') {
                await handleSetHOTD(interaction, db);
            }

        } catch (error) {
            console.error('Error in HOTD command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while processing the Hot Dog of the Day. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

async function handleViewHOTD(interaction, db) {
    const hotdogOfTheDay = await db.getHotdogOfTheDay();
    
    if (!hotdogOfTheDay) {
        const embed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('🌭 Hot Dog of the Day')
            .setDescription('No Hot Dog of the Day has been set yet! Admins can set one using `/hotd set`.')
            .setTimestamp();
        
        return await interaction.reply({ embeds: [embed] });
    }

    const embed = new EmbedBuilder()
        .setColor('#FF6B35')
        .setTitle('🌭 Today\'s Hot Dog of the Day!')
        .addFields(
            {
                name: '🏷️ Name',
                value: hotdogOfTheDay.name,
                inline: false
            },
            {
                name: '📝 Description',
                value: hotdogOfTheDay.description,
                inline: false
            },
            {
                name: '🧅 Featured Ingredients',
                value: hotdogOfTheDay.featured_ingredients,
                inline: false
            },
            {
                name: '⚡ Bonus XP',
                value: `+${hotdogOfTheDay.xp_bonus} XP when you include these ingredients!`,
                inline: false
            },
            {
                name: '💡 How to Get Bonus',
                value: 'Use `/hotdog` with ingredients that match at least half of the featured ingredients to earn the bonus XP!',
                inline: false
            }
        )
        .setFooter({ text: `Set on ${new Date().toLocaleDateString()}` })
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });
}

async function handleSetHOTD(interaction, db) {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
        const errorEmbed = EmbedUtils.createErrorEmbed('You need Administrator permissions to set the Hot Dog of the Day!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const name = interaction.options.getString('name');
    const description = interaction.options.getString('description');
    const ingredients = interaction.options.getString('ingredients');
    const xpBonus = interaction.options.getInteger('xp_bonus');
    const userId = interaction.user.id;

    // Validate inputs
    if (name.length > 100) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Hot dog name must be 100 characters or less!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    if (description.length > 500) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Description must be 500 characters or less!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    if (ingredients.length > 200) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Ingredients list must be 200 characters or less!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Set the Hot Dog of the Day
    await db.setHotdogOfTheDay(name, description, ingredients, xpBonus, userId);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Hot Dog of the Day Set!',
        `Successfully set "${name}" as today's Hot Dog of the Day with +${xpBonus} bonus XP!`
    );

    await interaction.reply({ embeds: [successEmbed] });

    // Optional: Announce to the server (you could add a channel setting for this)
    // const announcementEmbed = new EmbedBuilder()...
}