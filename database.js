const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'pulse.json');

// Initialize DB with default data if not exists
if (!fs.existsSync(dbPath)) {
    const defaultData = {
        lastCheckIn: Date.now(),
        checkInIntervalHours: 36,
        contactName: '妈妈',
        contactEmail: 'email@example.com',
        isAlertTriggered: false
    };
    fs.writeFileSync(dbPath, JSON.stringify(defaultData, null, 2));
}

// Helper to read DB
const readDB = () => {
    try {
        const data = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        return {};
    }
};

// Helper to write DB
const writeDB = (data) => {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

module.exports = {
    getState: () => {
        return readDB();
    },
    updateState: (updates) => {
        const current = readDB();
        const startState = { ...current };

        if (updates.lastCheckIn !== undefined) current.lastCheckIn = updates.lastCheckIn;
        if (updates.checkInIntervalHours !== undefined) current.checkInIntervalHours = updates.checkInIntervalHours;
        if (updates.contactName !== undefined) current.contactName = updates.contactName;
        if (updates.contactEmail !== undefined) current.contactEmail = updates.contactEmail;
        if (updates.isAlertTriggered !== undefined) current.isAlertTriggered = !!updates.isAlertTriggered;

        writeDB(current);
    }
};
