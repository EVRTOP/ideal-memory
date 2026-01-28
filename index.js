require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./database');
const scheduler = require('./cron');

const app = express();
const PORT = process.env.PORT || 3000; // Important for deployment (PaaS sets PORT)
const path = require('path');

app.use(cors());
app.use(bodyParser.json());

// Serve Static Frontend Files
// Assuming server is in /server and frontend is in / (parent)
app.use(express.static(path.join(__dirname, '../')));

// API Endpoints

// Get current state
app.get('/api/status', (req, res) => {
    const state = db.getState();
    res.json(state);
});

// Check-in action
app.post('/api/check-in', (req, res) => {
    db.updateState({
        lastCheckIn: Date.now(),
        isAlertTriggered: false
    });
    res.json({ success: true, message: 'Check-in successful' });
});

// Update Settings
app.post('/api/settings', (req, res) => {
    const { contactName, contactEmail, checkInIntervalHours } = req.body;

    // Validation
    if (!contactName || !contactEmail || !checkInIntervalHours) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    db.updateState({
        contactName,
        contactEmail,
        checkInIntervalHours
    });

    res.json({ success: true, message: 'Settings saved' });
});

// Test Email
app.post('/api/test-email', async (req, res) => {
    const { email: targetEmail } = req.body;
    const sent = await require('./email').sendTestEmail(targetEmail);
    if (sent) {
        res.json({ success: true, message: 'Test email sent' });
    } else {
        res.status(500).json({ error: 'Failed to send test email' });
    }
});

// Start Scheduler
scheduler.startScheduler();

// Start Server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
