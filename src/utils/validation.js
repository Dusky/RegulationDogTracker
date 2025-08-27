class ValidationUtils {
    static validateHotdogCount(count) {
        const num = parseInt(count);
        if (isNaN(num)) {
            return { valid: false, error: 'Count must be a valid number!' };
        }
        if (num < 1) {
            return { valid: false, error: 'Count must be at least 1!' };
        }
        if (num > 1000) {
            return { valid: false, error: 'Maximum 1000 hot dogs per entry! (That\'s a lot of hot dogs!)' };
        }
        return { valid: true, value: num };
    }

    static validateIngredients(ingredients) {
        if (!ingredients || ingredients.trim().length === 0) {
            return { valid: true, value: null };
        }

        const trimmed = ingredients.trim();
        if (trimmed.length > 500) {
            return { valid: false, error: 'Ingredients list too long! Maximum 500 characters.' };
        }

        // Basic validation - check for reasonable ingredient format
        const ingredientList = trimmed.split(',').map(i => i.trim()).filter(i => i.length > 0);
        if (ingredientList.length > 20) {
            return { valid: false, error: 'Maximum 20 ingredients per entry!' };
        }

        return { valid: true, value: trimmed };
    }

    static validateEventName(name) {
        if (!name || name.trim().length === 0) {
            return { valid: false, error: 'Event name cannot be empty!' };
        }
        const trimmed = name.trim();
        if (trimmed.length < 3) {
            return { valid: false, error: 'Event name must be at least 3 characters!' };
        }
        if (trimmed.length > 50) {
            return { valid: false, error: 'Event name must be 50 characters or less!' };
        }
        // Check for valid characters (letters, numbers, spaces, common punctuation)
        if (!/^[a-zA-Z0-9\s\-_!.]+$/.test(trimmed)) {
            return { valid: false, error: 'Event name contains invalid characters!' };
        }
        return { valid: true, value: trimmed };
    }

    static validateEventDescription(description) {
        if (!description || description.trim().length === 0) {
            return { valid: false, error: 'Event description cannot be empty!' };
        }
        const trimmed = description.trim();
        if (trimmed.length > 500) {
            return { valid: false, error: 'Event description must be 500 characters or less!' };
        }
        return { valid: true, value: trimmed };
    }

    static validateEventDuration(duration) {
        const num = parseInt(duration);
        if (isNaN(num)) {
            return { valid: false, error: 'Duration must be a valid number of days!' };
        }
        if (num < 1) {
            return { valid: false, error: 'Duration must be at least 1 day!' };
        }
        if (num > 365) {
            return { valid: false, error: 'Duration cannot exceed 365 days!' };
        }
        return { valid: true, value: num };
    }

    static validateEventMultiplier(multiplier) {
        const num = parseFloat(multiplier);
        if (isNaN(num)) {
            return { valid: false, error: 'Multiplier must be a valid number!' };
        }
        if (num <= 0) {
            return { valid: false, error: 'Multiplier must be greater than 0!' };
        }
        if (num > 10) {
            return { valid: false, error: 'Multiplier cannot exceed 10x!' };
        }
        return { valid: true, value: num };
    }

    static validateTimeframe(timeframe) {
        const validTimeframes = ['all', 'daily', 'weekly', 'monthly'];
        if (!timeframe) {
            return { valid: true, value: 'all' };
        }
        const lower = timeframe.toLowerCase();
        if (!validTimeframes.includes(lower)) {
            return { 
                valid: false, 
                error: `Invalid timeframe! Use one of: ${validTimeframes.join(', ')}` 
            };
        }
        return { valid: true, value: lower };
    }

    static validateLeaderboardLimit(limit) {
        if (!limit) {
            return { valid: true, value: 10 };
        }
        const num = parseInt(limit);
        if (isNaN(num)) {
            return { valid: false, error: 'Limit must be a valid number!' };
        }
        if (num < 1) {
            return { valid: false, error: 'Limit must be at least 1!' };
        }
        if (num > 50) {
            return { valid: false, error: 'Limit cannot exceed 50!' };
        }
        return { valid: true, value: num };
    }

    static validateUserCountModification(amount) {
        const num = parseInt(amount);
        if (isNaN(num)) {
            return { valid: false, error: 'Amount must be a valid number!' };
        }
        if (Math.abs(num) > 10000) {
            return { valid: false, error: 'Amount cannot exceed ±10,000!' };
        }
        return { valid: true, value: num };
    }

    static sanitizeString(str) {
        if (!str) return '';
        return str.trim().replace(/[<>@#&!]/g, '');
    }

    static validateNotes(notes) {
        if (!notes) {
            return { valid: true, value: null };
        }
        const trimmed = notes.trim();
        if (trimmed.length > 1000) {
            return { valid: false, error: 'Notes must be 1000 characters or less!' };
        }
        return { valid: true, value: trimmed };
    }

    static validateHotdogInfo(info) {
        if (!info) {
            return { valid: true, value: null };
        }
        const trimmed = info.trim();
        if (trimmed.length > 500) {
            return { valid: false, error: 'Hot dog info must be 500 characters or less!' };
        }
        return { valid: true, value: trimmed };
    }

    static validateTeamName(name) {
        if (!name || name.trim().length === 0) {
            return { valid: false, error: 'Team name cannot be empty!' };
        }
        const trimmed = name.trim();
        if (trimmed.length < 2) {
            return { valid: false, error: 'Team name must be at least 2 characters!' };
        }
        if (trimmed.length > 50) {
            return { valid: false, error: 'Team name must be 50 characters or less!' };
        }
        if (!/^[a-zA-Z0-9\s\-_!.]+$/.test(trimmed)) {
            return { valid: false, error: 'Team name contains invalid characters!' };
        }
        return { valid: true, value: trimmed };
    }

    static validateChallengeType(type) {
        const validTypes = ['daily', 'weekly'];
        if (!type || !validTypes.includes(type.toLowerCase())) {
            return { valid: false, error: 'Challenge type must be "daily" or "weekly"!' };
        }
        return { valid: true, value: type.toLowerCase() };
    }

    static validateRequirementType(type) {
        const validTypes = ['count', 'ingredients', 'streak', 'team'];
        if (!type || !validTypes.includes(type.toLowerCase())) {
            return { valid: false, error: 'Requirement type must be one of: count, ingredients, streak, team!' };
        }
        return { valid: true, value: type.toLowerCase() };
    }

    static isValidDiscordId(id) {
        return /^\d{17,19}$/.test(id);
    }
}

module.exports = ValidationUtils;