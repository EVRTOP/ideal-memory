/**
 * Pulse - Life Check-in App Logic (API Version)
 * Communicates with Node.js backend.
 */

const API_URL = '/api';

// DOM Elements
const timeDisplay = document.getElementById('time-remaining');
const progressRing = document.getElementById('progress-ring');
const checkInBtn = document.getElementById('check-in-btn');
const lastCheckText = document.getElementById('last-check-text');
const statusIndicator = document.getElementById('status-indicator');
const statusText = statusIndicator.querySelector('.status-text');

const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('close-settings');
const saveSettingsBtn = document.getElementById('save-settings');

const inputContactName = document.getElementById('contact-name');
const inputContactEmail = document.getElementById('contact-email');
const selectCheckInFreq = document.getElementById('check-in-freq');

const alertOverlay = document.getElementById('alert-overlay');
const alertContactEmail = document.getElementById('alert-contact-email');
const resetAlertBtn = document.getElementById('reset-alert-btn');

// Constants
const RADIUS = 120;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// State (Fetched from server)
let state = {
    lastCheckIn: Date.now(),
    checkInIntervalHours: 36,
    emergencyContact: {
        name: '',
        email: ''
    },
    isAlertTriggered: false
};

// --- Initialization ---

function init() {
    setupEventListeners();

    // Setup Progress Ring
    progressRing.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
    progressRing.style.strokeDashoffset = 0;

    // Start Loops
    fetchState();
    setInterval(fetchState, 5000); // Sync state every 5 seconds
    setInterval(updateLocalTimer, 1000); // Update UI every second
}

// --- API Interactions ---

async function fetchState() {
    try {
        const res = await fetch(`${API_URL}/status`);
        if (!res.ok) throw new Error('API Error');
        const data = await res.json();

        // Map backend flat structure to frontend object structure
        state.lastCheckIn = data.lastCheckIn;
        state.checkInIntervalHours = data.checkInIntervalHours;
        state.emergencyContact.name = data.contactName;
        state.emergencyContact.email = data.contactEmail;
        state.isAlertTriggered = !!data.isAlertTriggered;

        updateUI();
    } catch (e) {
        console.error('Failed to fetch state:', e);
        // Optionally show "Offline" indicator
    }
}

async function sendCheckIn() {
    try {
        await fetch(`${API_URL}/check-in`, { method: 'POST' });
        fetchState(); // Refresh immediately
    } catch (e) {
        alert('签到失败，无法连接服务器');
    }
}

async function sendSettings(name, email, freq) {
    try {
        const res = await fetch(`${API_URL}/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contactName: name,
                contactEmail: email,
                checkInIntervalHours: freq
            })
        });
        if (!res.ok) throw new Error('Save Failed');
        fetchState();
    } catch (e) {
        alert('保存失败，无法连接服务器');
    }
}


async function sendTestEmail() {
    const email = inputContactEmail.value.trim();
    if (!email || !email.includes('@')) {
        alert('请先输入有效的邮箱地址');
        return;
    }

    const btn = document.getElementById('test-email-btn');
    const originalText = btn.textContent;
    btn.textContent = '发送中...';
    btn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/test-email`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        if (res.ok) {
            alert('测试邮件已发送！请检查收件箱（包括垃圾邮件）。');
        } else {
            throw new Error('Failed');
        }
    } catch (e) {
        alert('发送失败。请检查服务器控制台日志或邮箱配置。');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

// --- Core Logic (UI Only) ---

function updateLocalTimer() {
    // Only visual update based on cached state
    if (state.isAlertTriggered) {
        showAlert();
        return;
    } else {
        hideAlert();
    }

    const now = Date.now();
    const intervalMs = state.checkInIntervalHours * 60 * 60 * 1000;
    const expiryTime = state.lastCheckIn + intervalMs;
    const timeLeft = expiryTime - now;

    if (timeLeft <= 0) {
        // We don't trigger alert here locally anymore, 
        // we wait for backend to tell us 'isAlertTriggered' 
        // OR we just show 00:00:00 until next sync.
        // But for better UX, let's show 0.
        updateTimerDisplay(0);
        updateProgressRing(0, intervalMs);
        updateStatus(0);
        return;
    }

    updateTimerDisplay(timeLeft);
    updateProgressRing(timeLeft, intervalMs);
    updateStatus(timeLeft);
}

function updateUI() {
    // Sync settings inputs
    if (document.activeElement !== inputContactName &&
        document.activeElement !== inputContactEmail &&
        document.activeElement !== selectCheckInFreq) {

        inputContactName.value = state.emergencyContact.name || '';
        inputContactEmail.value = state.emergencyContact.email || '';
        selectCheckInFreq.value = state.checkInIntervalHours;
    }

    updateLastCheckText();

    if (state.isAlertTriggered) {
        showAlert();
    } else {
        hideAlert();
    }
}

function checkIn() {
    sendCheckIn();
}

function resetAlert() {
    sendCheckIn(); // Resetting is effectively checking in
}

// --- UI Helpers ---

function updateTimerDisplay(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    const format = (v) => v.toString().padStart(2, '0');
    timeDisplay.textContent = `${format(h)}:${format(m)}:${format(s)}`;
}

function updateProgressRing(timeLeft, totalTime) {
    const offset = CIRCUMFERENCE - (timeLeft / totalTime) * CIRCUMFERENCE;
    progressRing.style.strokeDashoffset = offset;

    // Color transition based on percentage
    const percent = timeLeft / totalTime;
    let color = '#00ff88'; // Safe

    if (percent < 0.1) {
        color = '#ff3333'; // Danger
    } else if (percent < 0.25) {
        color = '#ffaa33'; // Warning
    }

    progressRing.style.stroke = color;
}

function updateStatus(timeLeft) {
    const hoursLeft = timeLeft / (1000 * 60 * 60);

    statusIndicator.className = 'status-indicator';

    if (hoursLeft <= 0) {
        statusIndicator.classList.add('danger');
        statusText.textContent = '严重警告';
    } else if (hoursLeft < 6) {
        statusIndicator.classList.add('danger');
        statusText.textContent = '即将需要签到';
        statusIndicator.style.color = '#ffaa33';
        statusIndicator.style.boxShadow = '0 0 10px rgba(255, 170, 51, 0.4)';
    } else {
        statusIndicator.classList.add('safe');
        statusText.textContent = '系统运行中';
    }
}

function updateLastCheckText() {
    const date = new Date(state.lastCheckIn);
    lastCheckText.textContent = `上次签到: ${date.toLocaleString()}`;
}

function showAlert() {
    alertContactEmail.textContent = state.emergencyContact.email;
    alertOverlay.classList.remove('hidden');
}

function hideAlert() {
    alertOverlay.classList.add('hidden');
}

// --- Settings ---

function saveSettings() {
    const name = inputContactName.value.trim();
    const email = inputContactEmail.value.trim();
    const freq = parseInt(selectCheckInFreq.value, 10);

    if (!name) {
        alert('请输入紧急联系人姓名');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('请输入有效的邮箱地址 (例如: name@example.com)');
        return;
    }

    sendSettings(name, email, freq);
    closeSettings();
}

function openSettings() {
    settingsModal.classList.remove('hidden');
}

function closeSettings() {
    settingsModal.classList.add('hidden');
}

// --- Event Listeners ---

function setupEventListeners() {
    checkInBtn.addEventListener('click', checkIn);

    settingsBtn.addEventListener('click', openSettings);
    closeSettingsBtn.addEventListener('click', closeSettings);
    saveSettingsBtn.addEventListener('click', saveSettings);
    document.getElementById('test-email-btn').addEventListener('click', sendTestEmail);

    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeSettings();
    });

    resetAlertBtn.addEventListener('click', resetAlert);
}

// Boot
init();
