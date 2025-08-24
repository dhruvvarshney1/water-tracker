// Set theme on initial load
if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.documentElement.classList.add('dark')
} else {
  document.documentElement.classList.remove('dark')
}

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const currentIntakeEl = document.getElementById('current-intake');
    const goalIntakeEl = document.getElementById('goal-intake');
    const progressBarEl = document.getElementById('progress-bar');
    const progressPercentageEl = document.getElementById('progress-percentage');
    const glassFillEl = document.getElementById('glass-fill');
    const congratsMessageEl = document.getElementById('congrats-message');
    
    const weightInput = document.getElementById('weight-input');
    const activityLevelSelect = document.getElementById('activity-level');
    const calculateGoalBtn = document.getElementById('calculate-goal-btn');
    
    const amountInput = document.getElementById('amount-input');
    const addDrinkBtn = document.getElementById('add-drink-btn');
    const drinkOptionsContainer = document.getElementById('drink-options');
    
    const historyListEl = document.getElementById('history-list');
    const emptyLogMessageEl = document.getElementById('empty-log-message');
    const resetDayBtn = document.getElementById('reset-day-btn');

    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeToggleDarkIcon = document.getElementById('theme-toggle-dark-icon');
    const themeToggleLightIcon = document.getElementById('theme-toggle-light-icon');

    const reminderIntervalInput = document.getElementById('reminder-interval');
    const toggleRemindersBtn = document.getElementById('toggle-reminders-btn');
    const reminderStatusEl = document.getElementById('reminder-status');

    const confirmationModal = document.getElementById('confirmation-modal');
    const modalConfirmBtn = document.getElementById('modal-confirm-btn');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');

    // --- State Management ---
    let reminderTimerId = null;
    let state = {
        goal: 2000,
        currentIntake: 0,
        drinks: [],
        selectedDrink: 'water',
        reminders: {
            active: false,
            interval: 60 // in minutes
        }
    };

    const drinkIcons = { water: '💧', coffee: '☕', tea: '🍵', juice: '🧃' };
    
    // --- Dark Mode Logic ---
    const updateThemeIcons = () => {
        if (document.documentElement.classList.contains('dark')) {
            themeToggleLightIcon.classList.remove('hidden');
            themeToggleDarkIcon.classList.add('hidden');
        } else {
            themeToggleLightIcon.classList.add('hidden');
            themeToggleDarkIcon.classList.remove('hidden');
        }
    };

    themeToggleBtn.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        localStorage.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        updateThemeIcons();
    });

    // --- Utility Functions ---
    const getTodayKey = () => `hydrationData-${new Date().toISOString().split('T')[0]}`;
    const saveData = () => localStorage.setItem(getTodayKey(), JSON.stringify(state));
    const loadData = () => {
        const savedData = localStorage.getItem(getTodayKey());
        if (savedData) state = JSON.parse(savedData);
    };

    // --- UI Update Functions ---
    const updateUI = () => {
        goalIntakeEl.textContent = state.goal;
        currentIntakeEl.textContent = state.currentIntake;
        
        const progress = state.goal > 0 ? (state.currentIntake / state.goal) * 100 : 0;
        const clampedProgress = Math.min(progress, 100);

        progressBarEl.style.width = `${clampedProgress}%`;
        glassFillEl.style.height = `${clampedProgress}%`;
        progressPercentageEl.textContent = `${Math.round(progress)}%`;

        if (state.currentIntake >= state.goal) {
            congratsMessageEl.classList.remove('hidden');
            progressBarEl.classList.replace('bg-blue-500', 'bg-green-500');
        } else {
            congratsMessageEl.classList.add('hidden');
            progressBarEl.classList.replace('bg-green-500', 'bg-blue-500');
        }

        renderHistory();
        updateReminderUI();
    };

    const renderHistory = () => {
        historyListEl.innerHTML = '';
        emptyLogMessageEl.classList.toggle('hidden', state.drinks.length > 0);
        if (state.drinks.length > 0) {
            [...state.drinks].reverse().forEach(drink => {
                const li = document.createElement('li');
                li.className = 'flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg';
                li.innerHTML = `<div class="flex items-center gap-3">
                                    <span class="text-xl">${drinkIcons[drink.type]}</span>
                                    <div>
                                        <p class="font-medium">${drink.amount} ml</p>
                                        <p class="text-xs text-gray-500 dark:text-gray-400">${drink.time}</p>
                                    </div>
                                </div>
                                <button data-id="${drink.id}" class="remove-drink-btn text-red-400 hover:text-red-600 text-xs font-semibold">REMOVE</button>`;
                historyListEl.appendChild(li);
            });
        } else {
             historyListEl.appendChild(emptyLogMessageEl);
        }
    };
    
    const updateReminderUI = () => {
        reminderIntervalInput.value = state.reminders.interval;
        if (state.reminders.active) {
            reminderStatusEl.textContent = `Reminders are active. You'll be notified every ${state.reminders.interval} minutes.`;
            toggleRemindersBtn.textContent = 'Disable Reminders';
            toggleRemindersBtn.classList.replace('bg-purple-600', 'bg-red-600');
            toggleRemindersBtn.classList.replace('hover:bg-purple-700', 'hover:bg-red-700');
        } else {
            reminderStatusEl.textContent = 'Reminders are currently disabled.';
            toggleRemindersBtn.textContent = 'Enable Reminders';
            toggleRemindersBtn.classList.replace('bg-red-600', 'bg-purple-600');
            toggleRemindersBtn.classList.replace('hover:bg-red-700', 'hover:bg-purple-700');
        }
    };
    
    // --- Notification Logic ---
    const showNotification = () => {
        if (Notification.permission === 'granted') {
            new Notification('Hydration Reminder! 💧', {
                body: "It's time to drink some water to stay hydrated and energized!",
                icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxOTIiIGhlaWdodD0iMTkyIiBmaWxsPSIjM2I4MmY2IiB2aWV3Qm94PSIwIDAgMjU2IDI1NiI+PHJlY3Qgd2lkdGg9IjI1NiIgaGVpZ2h0PSIyNTYiIGZpbGw9Im5vbmUiPjwvcmVjdD48cGF0aCBkPSJNMjA4LDEyOGExMDgsMTA4LDAsMCwxLTk0LjIsNzQuMkExMDkuMywxMDkuMywwLDAsMSw4OCwxMjhhNDAsNDAsMCwxLDEsNjQtMzJWODBhODAsODAsMCwxLDEsNTYsNDhaIj48L3BhdGg+PC9zdmc+'
            });
        }
    };

    const startReminders = () => {
        if (reminderTimerId) clearInterval(reminderTimerId); // Clear any existing timer
        const intervalMillis = state.reminders.interval * 60 * 1000;
        if (intervalMillis > 0) {
            reminderTimerId = setInterval(showNotification, intervalMillis);
        }
    };

    const stopReminders = () => {
        if (reminderTimerId) {
            clearInterval(reminderTimerId);
            reminderTimerId = null;
        }
    };

    const handleToggleReminders = async () => {
        if (state.reminders.active) {
            state.reminders.active = false;
            stopReminders();
        } else {
            if (Notification.permission === 'granted') {
                state.reminders.active = true;
                state.reminders.interval = parseInt(reminderIntervalInput.value) || 60;
                startReminders();
            } else if (Notification.permission === 'default') {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                    state.reminders.active = true;
                    state.reminders.interval = parseInt(reminderIntervalInput.value) || 60;
                    startReminders();
                } else {
                    reminderStatusEl.textContent = "Notification permission was denied.";
                }
            } else {
                 reminderStatusEl.textContent = "Notifications are blocked by your browser.";
            }
        }
        saveData();
        updateReminderUI();
    };

    // --- Event Handlers ---
    const handleCalculateGoal = () => {
        const weight = parseFloat(weightInput.value);
        const activityMultiplier = parseFloat(activityLevelSelect.value);
        if (weight > 0) {
            const baseIntake = weight * 35; // A common recommendation: 35ml per kg
            const calculatedGoal = Math.round((baseIntake * activityMultiplier) / 50) * 50; // Round to nearest 50
            state.goal = calculatedGoal;
            saveData();
            updateUI();
        }
    };

    const handleAddDrink = () => {
        const amount = parseInt(amountInput.value);
        if (amount > 0) {
            state.drinks.push({
                id: Date.now(),
                type: state.selectedDrink,
                amount: amount,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
            state.currentIntake += amount;
            saveData();
            updateUI();
        }
    };

    const handleRemoveDrink = (e) => {
        if (e.target.classList.contains('remove-drink-btn')) {
            const drinkId = parseInt(e.target.dataset.id);
            const drinkToRemove = state.drinks.find(d => d.id === drinkId);
            if (drinkToRemove) {
                state.currentIntake -= drinkToRemove.amount;
                state.drinks = state.drinks.filter(d => d.id !== drinkId);
                saveData();
                updateUI();
            }
        }
    };
    
    const handleResetDay = () => {
        state.currentIntake = 0;
        state.drinks = [];
        saveData();
        updateUI();
        confirmationModal.classList.add('hidden');
    };
    
    const handleSelectDrink = (e) => {
        const button = e.target.closest('.drink-icon');
        if (!button) return;
        state.selectedDrink = button.dataset.drink;
        document.querySelectorAll('.drink-icon').forEach(btn => btn.classList.remove('drink-icon-selected'));
        button.classList.add('drink-icon-selected');
    };

    // --- Initial Setup ---
    calculateGoalBtn.addEventListener('click', handleCalculateGoal);
    addDrinkBtn.addEventListener('click', handleAddDrink);
    historyListEl.addEventListener('click', handleRemoveDrink);
    resetDayBtn.addEventListener('click', () => confirmationModal.classList.remove('hidden'));
    modalCancelBtn.addEventListener('click', () => confirmationModal.classList.add('hidden'));
    modalConfirmBtn.addEventListener('click', handleResetDay);
    drinkOptionsContainer.addEventListener('click', handleSelectDrink);
    toggleRemindersBtn.addEventListener('click', handleToggleReminders);
    
    // Initialize app
    updateThemeIcons();
    loadData();
    if (state.reminders.active && Notification.permission === 'granted') {
        startReminders();
    }
    updateUI();
});
