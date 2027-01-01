// मुख्य डेटा और स्टेट
let userProfile = {
    mainSubjects: [],
    extraSubjects: [],
    dailyGoalMinutes: 120,
    currentStreak: 5
};

let studySessions = [];
let timerInterval = null;
let secondsElapsed = 0;
let isTimerRunning = false;

// डोम लोड होने पर इनिशियलाइज़ करें
document.addEventListener('DOMContentLoaded', () => {
    initTimerControls();
    loadDashboard();
});

// टाइमर और रिमाइंडर लॉजिक
function initTimerControls() {
    const startBtn = document.getElementById('start-timer');
    const stopBtn = document.getElementById('stop-timer');
    const timerDisplay = document.getElementById('timer-display');

    if (!startBtn || !timerDisplay) return;

    startBtn.addEventListener('click', () => {
        if (!isTimerRunning) {
            isTimerRunning = true;
            startBtn.disabled = true;
            if (stopBtn) stopBtn.disabled = false;

            timerInterval = setInterval(() => {
                secondsElapsed++;
                updateTimerUI(timerDisplay);
                checkBreakNotification();
            }, 1000);
        }
    });

    if (stopBtn) {
        stopBtn.addEventListener('click', () => {
            clearInterval(timerInterval);
            isTimerRunning = false;
            startBtn.disabled = false;
            stopBtn.disabled = true;

            const minutes = Math.floor(secondsElapsed / 60);
            saveSession(minutes);
        });
    }
}

function updateTimerUI(displayElement) {
    const hrs = Math.floor(secondsElapsed / 3600);
    const mins = Math.floor((secondsElapsed % 3600) / 60);
    const secs = secondsElapsed % 60;
    displayElement.textContent = 
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// 45 मिनट के बाद पढ़ाई का ब्रेक रिमाइंडर
function checkBreakNotification() {
    if (secondsElapsed > 0 && secondsElapsed % (45 * 60) === 0) {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification("समय हो गया है!", {
                body: "आपने लगातार पढ़ाई की है। अब 5 मिनट का ब्रेक लें और पानी पिएं।"
            });
        }
    }
}

// सेशन सेव करना और प्रोग्रेस अपडेट करना
function saveSession(minutesSpent) {
    if (minutesSpent === 0) return;

    const newSession = {
        id: Date.now(),
        date: new Date().toISOString().split('T')[0],
        minutes: minutesSpent,
        timestamp: new Date().toLocaleTimeString()
    };

    studySessions.push(newSession);
    localStorage.setItem('study_sessions', JSON.stringify(studySessions));

    // UI अपडेट करें
    updateDailyGoalProgress(minutesSpent);
    showGoalCompletionToast(minutesSpent);
}

// डेली प्रोग्रेस बार अपडेट करें
function updateDailyGoalProgress(addedMinutes) {
    const goalEl = document.getElementById('daily-goal-bar');
    if (!goalEl) return;

    const currentPercent = parseInt(goalEl.style.width) || 0;
    const addedPercent = Math.min(100, Math.round((addedMinutes / userProfile.dailyGoalMinutes) * 100));
    const newPercent = Math.min(100, currentPercent + addedPercent);

    goalEl.style.width = `${newPercent}%`;
    goalEl.textContent = `आज का लक्ष्य: ${newPercent}% पूर्ण`;
}

function showGoalCompletionToast(mins) {
    console.log(`सत्र सहेजा गया: ${mins} मिनट।`);
    // यहाँ आप एक सुंदर UI टोस्ट नोटिफिकेशन दिखा सकते हैं
}

// डैशबोर्ड लोड करना (PW स्टाइल रिपोर्ट)
function loadDashboard() {
    const saved = localStorage.getItem('study_sessions');
    if (saved) {
        studySessions = JSON.parse(saved);
        const totalMinutes = studySessions.reduce((acc, s) => acc + s.minutes, 0);
        updateDailyGoalProgress(totalMinutes);
    }
}
