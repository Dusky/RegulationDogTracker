const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(question) {
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            resolve(answer);
        });
    });
}

async function setup() {
    console.log('🌭 WeenieHutJr Bot Setup');
    console.log('========================\n');

    console.log('This script will help you configure your WeenieHutJr Discord bot.\n');

    // Check if .env already exists
    const envPath = path.join(__dirname, '..', '.env');
    if (fs.existsSync(envPath)) {
        const overwrite = await askQuestion('.env file already exists. Overwrite? (y/N): ');
        if (overwrite.toLowerCase() !== 'y' && overwrite.toLowerCase() !== 'yes') {
            console.log('Setup cancelled.');
            rl.close();
            return;
        }
    }

    console.log('\n📋 Please provide the following information:');
    console.log('You can find this information in your Discord Developer Portal (https://discord.com/developers/applications)\n');

    const botToken = await askQuestion('🤖 Bot Token: ');
    const clientId = await askQuestion('🆔 Client ID (Application ID): ');

    if (!botToken || !clientId) {
        console.log('❌ Bot token and client ID are required!');
        rl.close();
        return;
    }

    // Create .env file
    const envContent = `DISCORD_TOKEN=${botToken}
CLIENT_ID=${clientId}`;

    fs.writeFileSync(envPath, envContent);
    console.log('\n✅ .env file created successfully!');

    // Create data directory if it doesn't exist
    const dataDir = path.join(__dirname, '..', 'data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
        console.log('✅ Data directory created!');
    }

    console.log('\n🎉 Setup complete!');
    console.log('\nNext steps:');
    console.log('1. Run "npm install" to install dependencies');
    console.log('2. Run "node src/deploy-commands.js" to register slash commands');
    console.log('3. Run "npm start" to start the bot');
    console.log('\n📖 Check README.md for detailed setup instructions.');

    rl.close();
}

setup().catch(console.error);