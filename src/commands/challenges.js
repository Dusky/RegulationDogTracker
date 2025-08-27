const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const ValidationUtils = require('../utils/validation');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('challenges')
        .setDescription('View and manage daily/weekly challenges')
        .addSubcommand(subcommand =>
            subcommand
                .setName('active')
                .setDescription('View all active challenges and your progress'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setDescription('Create a new challenge (Admin only)')
                .addStringOption(option =>
                    option.setName('type')
                        .setDescription('Challenge duration')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Daily', value: 'daily' },
                            { name: 'Weekly', value: 'weekly' }
                        ))
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Challenge name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Challenge description')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('requirement_type')
                        .setDescription('What users need to do')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Log X hot dogs', value: 'count' },
                            { name: 'Use ingredients X times', value: 'ingredients' },
                            { name: 'Maintain streak of X days', value: 'streak' },
                            { name: 'Team challenge', value: 'team' }
                        ))
                .addIntegerOption(option =>
                    option.setName('requirement_value')
                        .setDescription('Target number to achieve')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(1000))
                .addIntegerOption(option =>
                    option.setName('reward_xp')
                        .setDescription('XP reward for completion')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(500))
                .addStringOption(option =>
                    option.setName('reward_description')
                        .setDescription('Description of any additional rewards')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('end')
                .setDescription('End an active challenge (Admin only)')
                .addStringOption(option =>
                    option.setName('challenge_name')
                        .setDescription('Name of the challenge to end')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('View challenge leaderboard')
                .addStringOption(option =>
                    option.setName('challenge_name')
                        .setDescription('Specific challenge (optional)')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('history')
                .setDescription('View completed challenges and your achievements')),

    async execute(interaction, db) {
        try {
            const subcommand = interaction.options.getSubcommand();

            switch (subcommand) {
                case 'active':
                    await handleActiveChallenges(interaction, db);
                    break;
                case 'create':
                    await handleCreateChallenge(interaction, db);
                    break;
                case 'end':
                    await handleEndChallenge(interaction, db);
                    break;
                case 'leaderboard':
                    await handleChallengeLeaderboard(interaction, db);
                    break;
                case 'history':
                    await handleChallengeHistory(interaction, db);
                    break;
            }

        } catch (error) {
            console.error('Error in challenges command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while processing the challenge command. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

async function handleActiveChallenges(interaction, db) {
    const userId = interaction.user.id;
    const activeChallenges = await db.getActiveChallenges();
    
    if (!activeChallenges || activeChallenges.length === 0) {
        const embed = EmbedUtils.createErrorEmbed('No active challenges! Admins can create challenges with `/challenges create`.');
        return await interaction.reply({ embeds: [embed] });
    }

    // Get user's progress on each challenge
    const challengeProgress = await db.getUserChallengeProgress(userId, activeChallenges.map(c => c.id));
    
    const challengesEmbed = EmbedUtils.createActiveChallengesEmbed(activeChallenges, challengeProgress);
    await interaction.reply({ embeds: [challengesEmbed] });
}

async function handleCreateChallenge(interaction, db) {
    // Check admin permissions
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        const errorEmbed = EmbedUtils.createErrorEmbed('You need Administrator permissions to create challenges!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const type = interaction.options.getString('type');
    const name = interaction.options.getString('name');
    const description = interaction.options.getString('description');
    const requirementType = interaction.options.getString('requirement_type');
    const requirementValue = interaction.options.getInteger('requirement_value');
    const rewardXp = interaction.options.getInteger('reward_xp');
    const rewardDescription = interaction.options.getString('reward_description');
    const userId = interaction.user.id;

    // Validate inputs
    const nameValidation = ValidationUtils.validateEventName(name); // Reuse event validation
    if (!nameValidation.valid) {
        const errorEmbed = EmbedUtils.createErrorEmbed(nameValidation.error);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const descValidation = ValidationUtils.validateEventDescription(description);
    if (!descValidation.valid) {
        const errorEmbed = EmbedUtils.createErrorEmbed(descValidation.error);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if challenge name already exists
    const existingChallenge = await db.getChallengeByName(nameValidation.value);
    if (existingChallenge && existingChallenge.active) {
        const errorEmbed = EmbedUtils.createErrorEmbed('A challenge with this name is already active!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Calculate start and end dates
    const now = Date.now();
    let endDate;
    
    if (type === 'daily') {
        // Daily challenge ends at midnight
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        endDate = tomorrow.getTime();
    } else {
        // Weekly challenge ends in 7 days
        endDate = now + (7 * 24 * 60 * 60 * 1000);
    }

    // Create the challenge
    await db.createChallenge(
        nameValidation.value,
        descValidation.value,
        type,
        requirementType,
        requirementValue,
        rewardXp,
        rewardDescription,
        now,
        endDate,
        userId
    );

    const durationText = type === 'daily' ? 'until midnight' : 'for 7 days';
    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Challenge Created!',
        `Created "${nameValidation.value}" challenge running ${durationText} with ${rewardXp} XP reward!`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleEndChallenge(interaction, db) {
    // Check admin permissions
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        const errorEmbed = EmbedUtils.createErrorEmbed('You need Administrator permissions to end challenges!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const challengeName = interaction.options.getString('challenge_name');
    
    // Find the challenge
    const challenge = await db.getChallengeByName(challengeName);
    if (!challenge || !challenge.active) {
        const errorEmbed = EmbedUtils.createErrorEmbed('No active challenge found with that name!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // End the challenge and award completion rewards
    const completedUsers = await db.endChallenge(challenge.id);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Challenge Ended',
        `Successfully ended "${challenge.name}". ${completedUsers} users completed the challenge and received rewards!`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleChallengeLeaderboard(interaction, db) {
    const challengeName = interaction.options.getString('challenge_name');
    
    let challenge;
    if (challengeName) {
        challenge = await db.getChallengeByName(challengeName);
        if (!challenge) {
            const errorEmbed = EmbedUtils.createErrorEmbed('Challenge not found!');
            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    } else {
        // Get most recent active challenge
        const activeChallenges = await db.getActiveChallenges();
        if (!activeChallenges || activeChallenges.length === 0) {
            const errorEmbed = EmbedUtils.createErrorEmbed('No active challenges to show leaderboard for!');
            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
        challenge = activeChallenges[0]; // Most recent
    }

    const leaderboard = await db.getChallengeLeaderboard(challenge.id);
    const leaderboardEmbed = EmbedUtils.createChallengeLeaderboardEmbed(challenge, leaderboard);
    
    await interaction.reply({ embeds: [leaderboardEmbed] });
}

async function handleChallengeHistory(interaction, db) {
    const userId = interaction.user.id;
    const completedChallenges = await db.getUserCompletedChallenges(userId);
    
    if (!completedChallenges || completedChallenges.length === 0) {
        const embed = EmbedUtils.createErrorEmbed('You haven\'t completed any challenges yet! Check `/challenges active` to see what\'s available.');
        return await interaction.reply({ embeds: [embed] });
    }

    const historyEmbed = EmbedUtils.createChallengeHistoryEmbed(completedChallenges, interaction.user);
    await interaction.reply({ embeds: [historyEmbed] });
}