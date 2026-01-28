const cron = require('node-cron');
const db = require('./database');
const email = require('./email');

// Check every minute
const startScheduler = () => {
    console.log('Scheduler started...');

    cron.schedule('* * * * *', async () => {
        const state = db.getState();

        // If alert already triggered, don't spam
        if (state.isAlertTriggered) return;

        const now = Date.now();
        const intervalMs = state.checkInIntervalHours * 60 * 60 * 1000;
        const expiryTime = state.lastCheckIn + intervalMs;

        if (now > expiryTime) {
            console.log('ALERT: Timer expired. Triggering email...');

            // Mark as triggered FIRST to avoid race conditions/spam
            db.updateState({ isAlertTriggered: true });

            // Send Email
            const sent = await email.sendAlertEmail(state.contactEmail, state.contactName, state.lastCheckIn);

            if (sent) {
                console.log('Alert email execution completed successfully.');
            } else {
                console.log('Alert email execution failed.');
            }
        }
    });
};

module.exports = { startScheduler };
