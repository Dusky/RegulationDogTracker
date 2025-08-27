# 🌭 Regulation Dog Tracker

> **Advanced Discord bot for tracking hot dog consumption with teams, challenges, achievements, and detailed logging**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16.9.0-brightgreen.svg)](https://nodejs.org/)
[![Discord.js](https://img.shields.io/badge/discord.js-v14.14.1-blue.svg)](https://discord.js.org/)

## ✨ Features

### 🌭 **Enhanced Hot Dog Logging**
- **Individual Tracking**: Each hot dog gets a unique ID for detailed recall
- **Rich Metadata**: Add photos, notes, ingredients, and detailed info
- **Smart Validation**: Comprehensive input validation and error handling
- **Photo Support**: Upload and attach photos to your hot dog logs

### 🎮 **Gamification System**
- **XP & Levels**: Earn XP and unlock titles from "Newbie Nibbler" to "Ultimate Hot Dog God"
- **Achievements**: 12+ unlockable badges for various milestones
- **Streak Tracking**: Daily consumption streaks with best records
- **Hot Dog of the Day**: Daily specials with bonus XP for matching ingredients

### 🏆 **Competition & Teams**
- **Teams**: Create teams or auto-sync from Discord roles
- **Challenges**: Admin-customizable daily/weekly challenges
- **Leaderboards**: Individual and team rankings across multiple timeframes
- **Events**: Server-wide XP multiplier events

### 📊 **Advanced Analytics**
- **Detailed Stats**: Comprehensive consumption analytics and trends
- **Ingredient Tracking**: Favorite ingredients and usage statistics
- **Recent Activity**: Server-wide activity feeds
- **Hot Dog Recall**: Look up any hot dog by its unique ID

### ⚙️ **Admin Tools**
- **User Management**: Set/modify user counts and data
- **Event Creation**: Create XP bonus events and challenges
- **Team Management**: Sync Discord roles to teams
- **Server Statistics**: Detailed consumption analytics

## 🚀 Quick Start

### Prerequisites
- **Node.js** 16.9.0 or higher
- **Discord Bot Token** from [Discord Developer Portal](https://discord.com/developers/applications)
- **Administrator permissions** in your Discord server

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/Dusky/RegulationDogTracker.git
cd RegulationDogTracker
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up configuration**
```bash
npm run setup
```
*This will guide you through creating the `.env` file with your bot credentials*

4. **Deploy commands to Discord**
```bash
npm run deploy
```

5. **Start the bot**
```bash
npm start
```

### Alternative: One-Command Setup
```bash
npm run first-run
```
*Runs setup, deploy, and start in sequence*

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:
```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id_here
```

### Bot Permissions
When adding the bot to your server, ensure it has:
- `Send Messages`
- `Use Slash Commands` 
- `Embed Links`
- `Attach Files`
- `Read Message History`

## 📖 Commands Overview

### User Commands
| Command | Description |
|---------|-------------|
| `/hotdog` | Log hot dogs with photos, notes, and ingredients |
| `/profile` | View complete user stats and achievements |
| `/leaderboard` | View consumption rankings |
| `/recent` | View recent server activity |
| `/recall` | Look up specific hot dogs by ID |
| `/achievements` | View achievement progress |
| `/streak` | View streak statistics |
| `/ingredients` | View ingredient usage stats |
| `/favorites` | Manage favorite ingredients |
| `/teams` | Create, join, and manage teams |
| `/challenges` | View and participate in challenges |
| `/hotd` | View Hot Dog of the Day |
| `/events` | View active server events |
| `/help` | Complete command documentation |

### Admin Commands
| Command | Description |
|---------|-------------|
| `/admin` | User and server management tools |
| `/hotd set` | Set Hot Dog of the Day |
| `/challenges create` | Create daily/weekly challenges |
| `/teams sync-roles` | Auto-create teams from Discord roles |

## 🗄️ Database Schema

The bot uses SQLite with the following main tables:
- **users**: User profiles, stats, and preferences
- **individual_hotdogs**: Each hot dog with unique ID and metadata
- **hotdog_logs**: Consumption log entries
- **teams**: Team information and stats
- **challenges**: Daily/weekly challenges
- **achievements**: Achievement definitions and user progress

## 🛠️ Development

### Project Structure
```
RegulationDogTracker/
├── src/
│   ├── commands/          # Slash command implementations (16 commands)
│   ├── database/          # Database schema and operations
│   ├── utils/             # Utility functions and helpers
│   └── deploy-commands.js # Command registration script
├── scripts/               # Setup and maintenance scripts
├── data/                  # SQLite database storage
└── index.js              # Main bot file
```

### Adding New Commands
1. Create a new file in `src/commands/`
2. Follow the existing command structure
3. Run `npm run deploy` to register with Discord

### Database Backups
```bash
npm run backup
```
Creates both SQLite backup and JSON export in `backups/` directory.

## 🎯 Usage Examples

### Basic Hot Dog Logging
```
/hotdog count:3 ingredients:mustard,onions notes:Great lunch!
```

### Team Competition
```
/teams create name:"Hot Dog Heroes" description:"The best hot dog eaters"
/teams join team_name:"Hot Dog Heroes"
```

### Admin Challenge Creation
```
/challenges create type:weekly name:"Century Club" description:"Log 100 hot dogs this week" requirement_type:count requirement_value:100 reward_xp:500
```

## 📊 Key Features in Detail

### Individual Hot Dog Tracking
- Each hot dog gets a unique ID: `YYYYMMDD-USERID-LOGID-INDEX`
- Full metadata: ingredients, photos, notes, cooking info
- Searchable and recallable via `/recall` command

### Team System
- **User-created teams**: Anyone can create and manage teams
- **Role-based teams**: Auto-sync Discord roles as teams
- **Team competitions**: Shared goals and leaderboards

### Challenge System
- **Admin-customizable**: Flexible requirement types and rewards
- **Multiple types**: Count, ingredients, streak, team-based
- **Progress tracking**: Real-time progress monitoring

## 🔒 Privacy & Security

- Users can only recall their own hot dogs (unless admin or same team)
- Team members can view each other's detailed logs
- Admin commands require Discord Administrator permission
- No sensitive data logging or external API calls

## 🐛 Troubleshooting

### Common Issues

**Bot doesn't respond:**
- Verify bot token in `.env`
- Check bot permissions in server
- Ensure commands are deployed (`npm run deploy`)

**Database errors:**
- Check `data/` directory permissions
- Try `npm run backup` then delete database to reset

**Command registration fails:**
- Verify `CLIENT_ID` in `.env`
- Check bot is added to your server

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

- **GitHub Issues**: [Report bugs or request features](https://github.com/Dusky/RegulationDogTracker/issues)
- **Discord**: Join our support server (link coming soon)

## 🙏 Acknowledgments

- Built with [Discord.js](https://discord.js.org/) v14
- Database powered by [SQLite3](https://www.sqlite.org/)
- Inspired by gamification and community engagement

---

**Start tracking those hot dogs! 🌭**