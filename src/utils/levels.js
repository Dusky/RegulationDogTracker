class LevelSystem {
    static getLevelTitles() {
        return {
            1: "Newbie Nibbler",
            2: "Hot Dog Rookie",
            3: "Sausage Student",
            4: "Weenie Warrior",
            5: "Bun Believer",
            6: "Mustard Master",
            7: "Ketchup King",
            8: "Relish Royalty",
            9: "Onion Oracle",
            10: "Pickle Pro",
            15: "Condiment Connoisseur",
            20: "Hot Dog Hero",
            25: "Sausage Sage",
            30: "Weenie Wizard",
            40: "Hot Dog Legend",
            50: "Supreme Sausage Sultan",
            75: "Grand Weenie Master",
            100: "Ultimate Hot Dog God"
        };
    }

    static getLevelTitle(level) {
        const titles = this.getLevelTitles();
        
        // Find the highest title level that's <= user's level
        let title = titles[1]; // Default
        for (let levelThreshold of Object.keys(titles).map(Number).sort((a, b) => b - a)) {
            if (level >= levelThreshold) {
                title = titles[levelThreshold];
                break;
            }
        }
        
        return title;
    }

    static getXPForLevel(level) {
        return (level - 1) * 100;
    }

    static getLevelFromXP(xp) {
        return Math.floor(xp / 100) + 1;
    }

    static getXPProgress(xp) {
        const currentLevel = this.getLevelFromXP(xp);
        const currentLevelXP = this.getXPForLevel(currentLevel);
        const nextLevelXP = this.getXPForLevel(currentLevel + 1);
        const progressXP = xp - currentLevelXP;
        const neededXP = nextLevelXP - currentLevelXP;
        
        return {
            currentLevel,
            progressXP,
            neededXP,
            percentage: Math.floor((progressXP / neededXP) * 100)
        };
    }

    static createProgressBar(percentage, length = 20) {
        const filledLength = Math.floor((percentage / 100) * length);
        const filled = '█'.repeat(filledLength);
        const empty = '░'.repeat(length - filledLength);
        return `${filled}${empty}`;
    }

    static getXPFromCount(count, multiplier = 1.0) {
        return Math.floor(count * 10 * multiplier);
    }
}

module.exports = LevelSystem;