const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const ValidationUtils = require('../utils/validation');
const EmbedUtils = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('teams')
        .setDescription('Manage hot dog consumption teams')
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all teams in this server'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setDescription('Create a new team')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Team name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Team description')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('join')
                .setDescription('Join an existing team')
                .addStringOption(option =>
                    option.setName('team_name')
                        .setDescription('Name of the team to join')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('leave')
                .setDescription('Leave your current team'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('info')
                .setDescription('Get detailed information about a team')
                .addStringOption(option =>
                    option.setName('team_name')
                        .setDescription('Name of the team')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('View team leaderboard')
                .addStringOption(option =>
                    option.setName('timeframe')
                        .setDescription('Timeframe for leaderboard')
                        .setRequired(false)
                        .addChoices(
                            { name: 'All Time', value: 'all' },
                            { name: 'Monthly', value: 'monthly' },
                            { name: 'Weekly', value: 'weekly' },
                            { name: 'Daily', value: 'daily' }
                        )))
        .addSubcommand(subcommand =>
            subcommand
                .setName('sync-roles')
                .setDescription('Sync Discord roles to create role-based teams (Admin only)')
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('Discord role to sync as a team')
                        .setRequired(true))),

    async execute(interaction, db) {
        try {
            const subcommand = interaction.options.getSubcommand();

            switch (subcommand) {
                case 'list':
                    await handleListTeams(interaction, db);
                    break;
                case 'create':
                    await handleCreateTeam(interaction, db);
                    break;
                case 'join':
                    await handleJoinTeam(interaction, db);
                    break;
                case 'leave':
                    await handleLeaveTeam(interaction, db);
                    break;
                case 'info':
                    await handleTeamInfo(interaction, db);
                    break;
                case 'leaderboard':
                    await handleTeamLeaderboard(interaction, db);
                    break;
                case 'sync-roles':
                    await handleSyncRoles(interaction, db);
                    break;
            }

        } catch (error) {
            console.error('Error in teams command:', error);
            const errorEmbed = EmbedUtils.createErrorEmbed('An error occurred while processing the teams command. Please try again.');
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};

async function handleListTeams(interaction, db) {
    const teams = await db.getAllTeams();
    
    if (!teams || teams.length === 0) {
        const embed = EmbedUtils.createErrorEmbed('No teams exist yet! Create the first one with `/teams create`.');
        return await interaction.reply({ embeds: [embed] });
    }

    const teamListEmbed = EmbedUtils.createTeamsListEmbed(teams);
    await interaction.reply({ embeds: [teamListEmbed] });
}

async function handleCreateTeam(interaction, db) {
    const name = interaction.options.getString('name');
    const description = interaction.options.getString('description');
    const userId = interaction.user.id;
    const username = interaction.user.displayName || interaction.user.username;

    // Validate team name
    const nameValidation = ValidationUtils.validateTeamName(name);
    if (!nameValidation.valid) {
        const errorEmbed = EmbedUtils.createErrorEmbed(nameValidation.error);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if user is already on a team
    const existingTeam = await db.getUserTeam(userId);
    if (existingTeam) {
        const errorEmbed = EmbedUtils.createErrorEmbed(`You're already on team "${existingTeam.name}"! Leave your current team first.`);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if team name already exists
    const existingTeamByName = await db.getTeamByName(nameValidation.value);
    if (existingTeamByName) {
        const errorEmbed = EmbedUtils.createErrorEmbed('A team with that name already exists! Choose a different name.');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Ensure user exists in database
    let user = await db.getUser(userId);
    if (!user) {
        user = await db.createUser(userId, username);
    }

    // Create the team
    const teamId = await db.createTeam(nameValidation.value, description, userId);
    
    // Add creator to the team
    await db.joinTeam(userId, teamId);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Team Created!',
        `Successfully created team "${nameValidation.value}" and added you as the first member!`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleJoinTeam(interaction, db) {
    const teamName = interaction.options.getString('team_name');
    const userId = interaction.user.id;
    const username = interaction.user.displayName || interaction.user.username;

    // Check if user is already on a team
    const existingTeam = await db.getUserTeam(userId);
    if (existingTeam) {
        const errorEmbed = EmbedUtils.createErrorEmbed(`You're already on team "${existingTeam.name}"! Leave your current team first.`);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Find the team
    const team = await db.getTeamByName(teamName);
    if (!team) {
        const errorEmbed = EmbedUtils.createErrorEmbed('Team not found! Use `/teams list` to see available teams.');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Check if it's a role-based team and user has the role
    if (team.is_role_based && team.discord_role_id) {
        const hasRole = interaction.member.roles.cache.has(team.discord_role_id);
        if (!hasRole) {
            const errorEmbed = EmbedUtils.createErrorEmbed('You need the appropriate Discord role to join this team!');
            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }

    // Ensure user exists in database
    let user = await db.getUser(userId);
    if (!user) {
        user = await db.createUser(userId, username);
    }

    // Join the team
    await db.joinTeam(userId, team.id);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Team Joined!',
        `Welcome to team "${team.name}"! Your hot dog consumption will now contribute to the team total.`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleLeaveTeam(interaction, db) {
    const userId = interaction.user.id;

    // Check if user is on a team
    const team = await db.getUserTeam(userId);
    if (!team) {
        const errorEmbed = EmbedUtils.createErrorEmbed('You\'re not currently on any team!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Leave the team
    await db.leaveTeam(userId);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Team Left',
        `You've left team "${team.name}". Your future hot dog logs will no longer contribute to the team.`
    );

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleTeamInfo(interaction, db) {
    const teamName = interaction.options.getString('team_name');
    const userId = interaction.user.id;

    let team;
    if (teamName) {
        team = await db.getTeamByName(teamName);
        if (!team) {
            const errorEmbed = EmbedUtils.createErrorEmbed('Team not found! Use `/teams list` to see available teams.');
            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    } else {
        // Show user's current team
        team = await db.getUserTeam(userId);
        if (!team) {
            const errorEmbed = EmbedUtils.createErrorEmbed('You\'re not currently on any team! Specify a team name or join one first.');
            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }

    const teamInfoEmbed = await EmbedUtils.createTeamInfoEmbed(team, db);
    await interaction.reply({ embeds: [teamInfoEmbed] });
}

async function handleTeamLeaderboard(interaction, db) {
    const timeframe = interaction.options.getString('timeframe') || 'all';
    
    const teamLeaderboard = await db.getTeamLeaderboard(timeframe);
    const leaderboardEmbed = EmbedUtils.createTeamLeaderboardEmbed(teamLeaderboard, timeframe);
    
    await interaction.reply({ embeds: [leaderboardEmbed] });
}

async function handleSyncRoles(interaction, db) {
    // Check admin permissions
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        const errorEmbed = EmbedUtils.createErrorEmbed('You need Administrator permissions to sync roles!');
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const role = interaction.options.getRole('role');
    const userId = interaction.user.id;

    // Check if role is already synced
    const existingTeam = await db.getTeamByRoleId(role.id);
    if (existingTeam) {
        const errorEmbed = EmbedUtils.createErrorEmbed(`Role "${role.name}" is already synced to team "${existingTeam.name}"!`);
        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    // Create role-based team
    const teamId = await db.createRoleBasedTeam(role.name, `Auto-created team for ${role.name} role members`, userId, role.id);

    // Auto-add all users with this role to the team
    const membersAdded = await db.syncRoleToTeam(role.id, teamId, interaction.guild);

    const successEmbed = EmbedUtils.createSuccessEmbed(
        'Role Synced!',
        `Successfully created team "${role.name}" and added ${membersAdded} members with the role.`
    );

    await interaction.reply({ embeds: [successEmbed] });
}