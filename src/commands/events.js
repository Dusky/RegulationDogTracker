const { SlashCommandBuilder } = require('discord.js');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('events')
        .setDescription('View active events and their bonuses'),

    async execute(interaction, db) {
        try {
            // Get all events (active and recent past ones)
            const events = await db.getAllEvents();

            // Create events embed
            const eventsEmbed = EmbedUtils.createEventsListEmbed(events);
            
            await interaction.reply({ embeds: [eventsEmbed] });

        } catch (error) {
            console.error('Error in events command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while fetching events. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};