/**
 * Orbit Habit Tracker - Complete Renderer Controller
 * Pure Vanilla JavaScript connecting UI, Themes, Analytics, Focus Timer, and Electron IPC.
 */

(function () {
  'use strict';

  const THEMES = [
    { id: 'dark', label: 'Deep Space', short: 'Dark' },
    { id: 'light', label: 'Pure Daylight', short: 'Light' },
    { id: 'aurora', label: 'Midnight Aurora', short: 'Aurora' },
    { id: 'ember', label: 'Sunset Ember', short: 'Ember' },
    { id: 'cyber', label: 'Cyber Neon', short: 'Cyber' }
  ];

  const state = {
    data: null,
    todayKey: '',
    activeTab: 'dashboard',
    filter: 'all',
    categoryFilter: 'all',
    searchQuery: '',
    selectedHeatmapDate: null,
    appInfo: null,
    storageStats: null,
    audioCtx: null,
    focus: {
      totalSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      running: false,
      intervalId: null,
      habitId: ''
    }
  };

  const elements = {
    titlebarDate: document.getElementById('titlebar-date'),
    btnQuickTheme: document.getElementById('btn-quick-theme'),
    quickThemeLabel: document.getElementById('quick-theme-label'),
    windowControls: document.getElementById('window-controls'),
    btnMinimize: document.getElementById('btn-minimize'),
    btnMaximize: document.getElementById('btn-maximize'),
    btnClose: document.getElementById('btn-close'),
    iconMaximize: document.getElementById('icon-maximize'),
    iconRestore: document.getElementById('icon-restore'),

    userAvatar: document.getElementById('user-avatar'),
    userName: document.getElementById('user-name'),
    userRank: document.getElementById('user-rank'),
    navItems: document.querySelectorAll('.nav-item'),
    navHabitCount: document.getElementById('nav-habit-count'),
    orbitPct: document.getElementById('orbit-pct'),
    orbitProgressBar: document.getElementById('orbit-progress-bar'),
    orbitStatusText: document.getElementById('orbit-status-text'),
    storageStatusText: document.getElementById('storage-status-text'),

    viewSections: document.querySelectorAll('.view-section'),
    greetingHeading: document.getElementById('greeting-text'),
    greetingSub: document.getElementById('greeting-sub'),

    metricTodayProgress: document.getElementById('metric-today-progress'),
    metricActiveStreak: document.getElementById('metric-active-streak'),
    metricCompletedCount: document.getElementById('metric-completed-count'),
    metricBestStreak: document.getElementById('metric-best-streak'),

    habitsCounter: document.getElementById('habits-counter'),
    habitsList: document.getElementById('habits-list'),
    habitSearchInput: document.getElementById('habit-search-input'),
    habitCategoryFilter: document.getElementById('habit-category-filter'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    btnOpenAddModal: document.getElementById('btn-open-add-modal'),
    btnOpenFocusModal: document.getElementById('btn-open-focus-modal'),
    btnFocusLabel: document.getElementById('btn-focus-label'),

    analyticsConsistency: document.getElementById('analytics-consistency'),
    analyticsTotalCheckins: document.getElementById('analytics-total-checkins'),
    analyticsPerfectDays: document.getElementById('analytics-perfect-days'),
    analyticsHabitCount: document.getElementById('analytics-habit-count'),
    weeklyVelocityChart: document.getElementById('weekly-velocity-chart'),
    analyticsHeatmap: document.getElementById('analytics-heatmap'),
    heatmapInspector: document.getElementById('heatmap-inspector'),
    categoryBreakdownList: document.getElementById('category-breakdown-list'),
    topStreaksList: document.getElementById('top-streaks-list'),

    activeThemeBadge: document.getElementById('active-theme-badge'),
    themeCards: document.querySelectorAll('.theme-card'),
    toggleSound: document.getElementById('toggle-sound'),
    toggleWeekStrip: document.getElementById('toggle-week-strip'),
    toggleCompact: document.getElementById('toggle-compact'),
    toggleNotifications: document.getElementById('toggle-notifications'),
    btnTestNotification: document.getElementById('btn-test-notification'),

    settingsStoragePath: document.getElementById('settings-storage-path'),
    settingsStorageSize: document.getElementById('settings-storage-size'),
    settingsStorageMtime: document.getElementById('settings-storage-mtime'),
    settingsPlatform: document.getElementById('settings-platform'),
    btnForceSave: document.getElementById('btn-force-save'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    inputImportFile: document.getElementById('input-import-file'),
    btnResetDefaults: document.getElementById('btn-reset-defaults'),
    inputUserName: document.getElementById('input-user-name'),
    inputUserTagline: document.getElementById('input-user-tagline'),
    inputDailyTarget: document.getElementById('input-daily-target'),
    btnSaveProfile: document.getElementById('btn-save-profile'),

    modalAddHabit: document.getElementById('modal-add-habit'),
    modalHabitTitle: document.getElementById('modal-habit-title'),
    habitEditId: document.getElementById('habit-edit-id'),
    btnSubmitHabit: document.getElementById('btn-submit-habit'),
    formNewHabit: document.getElementById('form-new-habit'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnCancelModal: document.getElementById('btn-cancel-modal'),

    modalFocus: document.getElementById('modal-focus'),
    btnCloseFocus: document.getElementById('btn-close-focus'),
    focusHabitSelect: document.getElementById('focus-habit-select'),
    focusPresets: document.querySelectorAll('.preset-btn'),
    focusProgressRing: document.getElementById('focus-progress-ring'),
    focusTimerDisplay: document.getElementById('focus-timer-display'),
    focusTimerStatus: document.getElementById('focus-timer-status'),
    btnFocusToggle: document.getElementById('btn-focus-toggle'),
    btnFocusReset: document.getElementById('btn-focus-reset'),
    btnFocusComplete: document.getElementById('btn-focus-complete'),

    toastContainer: document.getElementById('toast-container')
  };

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    edit: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    timer: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    trash: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    flame: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'
  };

  function formatDateKey(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatFriendlyDate(d) {
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function playChime(isCelebration = false) {
    if (!state.data?.settings?.soundEffects) return;
    try {
      if (!state.audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        state.audioCtx = new AudioContext();
      }
      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume();
      }

      const now = state.audioCtx.currentTime;
      const notes = isCelebration ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];

      notes.forEach((freq, idx) => {
        const osc = state.audioCtx.createOscillator();
        const gain = state.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.28);
        osc.connect(gain);
        gain.connect(state.audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.3);
      });
    } catch (err) {
      // Audio playback non-fatal
    }
  }

  function recalculateStreak(habit) {
    const history = habit.history || {};
    const today = new Date();
    let streak = 0;

    // Count consecutive days ending today or yesterday
    const todayDone = !!history[formatDateKey(today)]?.completed;
    let offset = todayDone ? 0 : 1;

    while (offset < 3650) {
      const d = new Date(today);
      d.setDate(d.getDate() - offset);
      const key = formatDateKey(d);
      if (history[key]?.completed) {
        streak++;
        offset++;
      } else {
        break;
      }
    }

    habit.streak = streak;
    if (streak > (habit.bestStreak || 0)) {
      habit.bestStreak = streak;
    }
  }

  function applyTheme(themeId, save = false) {
    const valid = THEMES.find(t => t.id === themeId) || THEMES[0];
    document.documentElement.setAttribute('data-theme', valid.id);
    elements.quickThemeLabel.textContent = valid.short;
    elements.activeThemeBadge.textContent = valid.label;

    elements.themeCards.forEach(card => {
      card.classList.toggle('active', card.dataset.themeChoice === valid.id);
    });

    if (window.electronAPI?.setWindowTheme) {
      window.electronAPI.setWindowTheme(valid.id);
    }

    if (save && state.data) {
      if (!state.data.user) state.data.user = {};
      state.data.user.theme = valid.id;
      persistData(`Theme switched to ${valid.label}`, 'info');
    }
  }

  function applySettingsClasses() {
    const settings = state.data?.settings || {};
    document.body.classList.toggle('compact-mode', !!settings.compactDensity);
    document.body.classList.toggle('hide-week-strip', settings.showWeekStrip === false);
  }

  function showToast(message, type = 'success', duration = 2800) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const dot = document.createElement('div');
    dot.className = 'toast-dot';

    const text = document.createElement('span');
    text.textContent = message;

    toast.appendChild(dot);
    toast.appendChild(text);
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-leave');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 250);
    }, duration);
  }

  function sendDesktopNotification(title, body) {
    if (!state.data?.settings?.notifications) return;
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(perm => {
          if (perm === 'granted') new Notification(title, { body });
        });
      }
    }
  }

  async function initPlatformAndControls() {
    state.todayKey = formatDateKey(new Date());
    elements.titlebarDate.textContent = formatFriendlyDate(new Date());

    if (typeof window.electronAPI !== 'undefined') {
      const platform = window.electronAPI.platform;
      document.body.classList.add(`platform-${platform}`);

      if (platform !== 'darwin') {
        elements.btnMinimize.addEventListener('click', () => window.electronAPI.windowControls.minimize());
        elements.btnMaximize.addEventListener('click', () => window.electronAPI.windowControls.maximize());
        elements.btnClose.addEventListener('click', () => window.electronAPI.windowControls.close());
        window.electronAPI.windowControls.onStateChange(({ isMaximized }) => updateMaximizeIcon(isMaximized));
        const initialMaximized = await window.electronAPI.windowControls.isMaximized();
        updateMaximizeIcon(initialMaximized);
      }

      state.appInfo = await window.electronAPI.getAppInfo();
      const osLabel = state.appInfo.platform === 'darwin' ? 'macOS' : state.appInfo.platform === 'win32' ? 'Windows' : state.appInfo.platform;
      elements.settingsPlatform.textContent = `${osLabel} (${state.appInfo.arch}) • Electron v${state.appInfo.electronVersion} • Node ${state.appInfo.nodeVersion}`;
    } else {
      elements.settingsPlatform.textContent = 'Web Browser Preview';
    }
  }

  function updateMaximizeIcon(isMaximized) {
    if (isMaximized) {
      elements.iconMaximize.classList.add('hidden');
      elements.iconRestore.classList.remove('hidden');
      elements.btnMaximize.setAttribute('title', 'Restore');
    } else {
      elements.iconMaximize.classList.remove('hidden');
      elements.iconRestore.classList.add('hidden');
      elements.btnMaximize.setAttribute('title', 'Maximize');
    }
  }

  async function loadInitialData() {
    try {
      if (window.electronAPI?.loadData) {
        const response = await window.electronAPI.loadData();
        if (response.success && response.data) {
          state.data = response.data;
          if (response.isNew) {
            showToast('Welcome to Orbit, Sadia! Starter rituals initialized.', 'info', 3600);
          }
        } else {
          throw new Error(response.error || 'Failed to load habit dataset');
        }
      } else {
        state.data = {
          user: { name: 'Sadia Islam', avatarText: 'SI', tagline: 'Building unbreakable momentum', dailyTarget: 5, theme: 'dark' },
          habits: [],
          settings: { notifications: true, soundEffects: true, compactDensity: false, showWeekStrip: true }
        };
      }
    } catch (err) {
      console.error('[Orbit] Error loading initial data:', err);
      showToast('Error reading local file: ' + err.message, 'warning');
    }

    (state.data.habits || []).forEach(recalculateStreak);
    applyTheme(state.data.user?.theme || 'dark', false);
    applySettingsClasses();
    await refreshStorageStats();
    renderAll();
  }

  async function persistData(actionDescription = 'Changes saved', toastType = 'success') {
    if (!window.electronAPI?.saveData) return;
    try {
      const result = await window.electronAPI.saveData(state.data);
      if (result.success) {
        if (actionDescription) showToast(actionDescription, toastType);
        await refreshStorageStats();
      } else {
        throw new Error(result.error);
      }
    } catch (err) {
      console.error('[Orbit] Failed to persist data:', err);
      showToast('Disk write failed: ' + err.message, 'warning');
    }
  }

  async function refreshStorageStats() {
    if (!window.electronAPI?.getStorageStats) return;
    try {
      const stats = await window.electronAPI.getStorageStats();
      state.storageStats = stats;
      if (stats.exists) {
        elements.settingsStoragePath.textContent = stats.filePath;
        elements.settingsStoragePath.setAttribute('title', stats.filePath);
        elements.settingsStorageSize.textContent = `${(stats.sizeBytes / 1024).toFixed(2)} KB`;
        elements.settingsStorageMtime.textContent = stats.lastModified
          ? new Date(stats.lastModified).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          : 'Just now';
        elements.storageStatusText.textContent = 'Local File Synced';
      }
    } catch (err) {
      console.error('[Orbit] Storage stats error:', err);
    }
  }

  function renderAll() {
    if (!state.data) return;
    renderUserProfile();
    renderDashboardMetrics();
    renderHabitsList();
    renderSidebarProgress();
    renderAnalytics();
    renderSettingsView();
    populateFocusHabitSelect();
  }

  function renderUserProfile() {
    const user = state.data.user || { name: 'Sadia Islam', avatarText: 'SI', tagline: 'Building unbreakable momentum' };
    elements.userName.textContent = user.name;
    elements.userAvatar.textContent = user.avatarText || user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    const habits = state.data.habits || [];
    const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);
    const tier = maxStreak >= 21 ? 4 : maxStreak >= 10 ? 3 : maxStreak >= 3 ? 2 : 1;
    elements.userRank.innerHTML = `<span class="pulse-dot"></span> Momentum Tier ${tier}`;

    const hour = new Date().getHours();
    let greeting = 'Good morning';
    if (hour >= 12 && hour < 17) greeting = 'Good afternoon';
    else if (hour >= 17) greeting = 'Good evening';

    elements.greetingHeading.textContent = `${greeting}, ${user.name.split(' ')[0]}`;
    elements.greetingSub.textContent = user.tagline || 'Track daily rituals, build lasting habits, and protect your momentum.';
  }

  function renderDashboardMetrics() {
    const habits = state.data.habits || [];
    const totalHabits = habits.length;
    let completedToday = 0;
    let maxActiveStreak = 0;
    let maxBestStreak = 0;

    habits.forEach(h => {
      if (h.history && h.history[state.todayKey]?.completed) completedToday++;
      if ((h.streak || 0) > maxActiveStreak) maxActiveStreak = h.streak;
      if ((h.bestStreak || 0) > maxBestStreak) maxBestStreak = h.bestStreak;
    });

    const completionRate = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;
    elements.metricTodayProgress.textContent = `${completionRate}%`;
    elements.metricActiveStreak.textContent = `${maxActiveStreak} Days`;
    elements.metricCompletedCount.textContent = `${completedToday} / ${totalHabits}`;
    elements.metricBestStreak.textContent = `${maxBestStreak} Days`;

    const remaining = Math.max(0, totalHabits - completedToday);
    elements.navHabitCount.textContent = remaining === 0 && totalHabits > 0 ? 'All done' : `${remaining} left`;
    elements.habitsCounter.textContent = `${totalHabits} Ritual${totalHabits === 1 ? '' : 's'}`;
  }

  function getLast7Days() {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      days.push({
        key: formatDateKey(d),
        label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        shortDay: d.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday: i === 0
      });
    }
    return days;
  }

  function renderHabitsList() {
    const habits = state.data.habits || [];
    elements.habitsList.innerHTML = '';

    const query = state.searchQuery.toLowerCase();
    const filteredHabits = habits.filter(habit => {
      const isDone = !!(habit.history && habit.history[state.todayKey]?.completed);
      if (state.filter === 'pending' && isDone) return false;
      if (state.filter === 'completed' && !isDone) return false;
      if (state.categoryFilter !== 'all' && habit.category !== state.categoryFilter) return false;
      if (query) {
        const hay = `${habit.name} ${habit.description || ''} ${habit.category || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (filteredHabits.length === 0) {
      const emptyState = document.createElement('div');
      emptyState.className = 'glass-card';
      emptyState.style.padding = '36px 20px';
      emptyState.style.textAlign = 'center';
      emptyState.innerHTML = `
        <p style="color: var(--text-secondary); font-size: 15px; margin-bottom: 6px;">No rituals match your current filter.</p>
        <p style="color: var(--text-muted); font-size: 13px;">Clear filters or click "+ New Habit" to add a daily ritual.</p>
      `;
      elements.habitsList.appendChild(emptyState);
      return;
    }

    const last7Days = getLast7Days();

    filteredHabits.forEach(habit => {
      const isDone = !!(habit.history && habit.history[state.todayKey]?.completed);
      const card = document.createElement('div');
      card.className = `habit-card ${isDone ? 'completed' : ''}`;
      card.dataset.habitId = habit.id;

      const weekDotsHtml = last7Days.map(day => {
        const dayDone = !!(habit.history && habit.history[day.key]?.completed);
        const dotBg = dayDone ? (habit.color || 'var(--accent-primary)') : '';
        return `
          <button type="button" class="week-dot-btn" data-date="${day.key}" title="${day.shortDay} (${day.key})">
            <span class="week-dot-label">${day.label}</span>
            <span class="week-dot ${dayDone ? 'done' : ''} ${day.isToday ? 'today-outline' : ''}" style="${dayDone ? `background:${dotBg};` : ''}"></span>
          </button>
        `;
      }).join('');

      card.innerHTML = `
        <div class="habit-color-indicator" style="background-color: ${habit.color || '#38bdf8'}; color: ${habit.color || '#38bdf8'};"></div>
        <div class="habit-checkbox" role="checkbox" aria-checked="${isDone}" title="${isDone ? 'Mark as incomplete' : 'Mark as complete'}">
          ${ICONS.check}
        </div>
        <div class="habit-details">
          <div class="habit-name">${escapeHtml(habit.name)}</div>
          <div class="habit-desc">${escapeHtml(habit.description || 'Daily habit ritual')}${habit.reminderTime ? ` • ${escapeHtml(habit.reminderTime)}` : ''}</div>
        </div>
        <div class="week-strip">${weekDotsHtml}</div>
        <div class="habit-meta-tags">
          <span class="tag-badge">${escapeHtml(habit.category || 'General')}</span>
          <span class="streak-badge">${ICONS.flame} ${habit.streak || 0}d</span>
        </div>
        <div class="habit-actions">
          <button class="btn-icon-action btn-focus-habit" title="Focus timer for this ritual">${ICONS.timer}</button>
          <button class="btn-icon-action btn-edit-habit" title="Edit ritual">${ICONS.edit}</button>
          <button class="btn-icon-action btn-icon-danger btn-delete-habit" title="Delete ritual">${ICONS.trash}</button>
        </div>
      `;

      card.querySelector('.habit-checkbox').addEventListener('click', () => toggleHabitDate(habit.id, state.todayKey));

      card.querySelectorAll('.week-dot-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleHabitDate(habit.id, btn.dataset.date);
        });
      });

      card.querySelector('.btn-focus-habit').addEventListener('click', (e) => {
        e.stopPropagation();
        openFocusModal(habit.id);
      });

      card.querySelector('.btn-edit-habit').addEventListener('click', (e) => {
        e.stopPropagation();
        openHabitModal(habit);
      });

      card.querySelector('.btn-delete-habit').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteHabit(habit.id);
      });

      elements.habitsList.appendChild(card);
    });
  }

  async function toggleHabitDate(habitId, dateKey) {
    const habit = state.data.habits.find(h => h.id === habitId);
    if (!habit) return;
    if (!habit.history) habit.history = {};

    const currentlyDone = !!habit.history[dateKey]?.completed;

    if (currentlyDone) {
      delete habit.history[dateKey];
    } else {
      habit.history[dateKey] = {
        completed: true,
        completedAt: new Date().toISOString()
      };
    }

    recalculateStreak(habit);

    // Check if all habits are completed today for celebration sound/notification
    const allHabits = state.data.habits || [];
    const allCompletedToday = allHabits.length > 0 && allHabits.every(h => h.history?.[state.todayKey]?.completed);

    if (!currentlyDone) {
      playChime(allCompletedToday && dateKey === state.todayKey);
      if (allCompletedToday && dateKey === state.todayKey) {
        sendDesktopNotification('Orbit Complete!', `Amazing work, ${state.data.user?.name || 'Sadia'}! All ${allHabits.length} rituals finished today.`);
      }
    }

    renderAll();

    const msg = currentlyDone
      ? `"${habit.name}" unchecked for ${dateKey === state.todayKey ? 'today' : dateKey}`
      : (allCompletedToday && dateKey === state.todayKey
        ? `100% Orbit achieved today! "${habit.name}" streak: ${habit.streak}d`
        : `"${habit.name}" completed! Streak: ${habit.streak}d`);

    await persistData(msg);
  }

  async function deleteHabit(habitId) {
    const habit = state.data.habits.find(h => h.id === habitId);
    if (!habit) return;

    if (!window.confirm(`Remove "${habit.name}" from Orbit?`)) return;

    state.data.habits = state.data.habits.filter(h => h.id !== habitId);
    renderAll();
    await persistData(`Deleted "${habit.name}"`);
  }

  function renderSidebarProgress() {
    const habits = state.data.habits || [];
    const total = habits.length;
    const completed = habits.filter(h => h.history && h.history[state.todayKey]?.completed).length;

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    elements.orbitPct.textContent = `${pct}%`;
    elements.orbitProgressBar.style.width = `${pct}%`;
    elements.orbitStatusText.textContent = `${completed} of ${total} rituals completed`;
  }

  function renderAnalytics() {
    const habits = state.data.habits || [];
    const totalHabits = habits.length;
    const today = new Date();

    // 1. 28-Day Heatmap + KPIs
    elements.analyticsHeatmap.innerHTML = '';
    let totalCheckins28 = 0;
    let perfectDays28 = 0;

    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = formatDateKey(d);

      const doneHabits = habits.filter(h => h.history && h.history[key]?.completed);
      const dayCount = doneHabits.length;
      totalCheckins28 += dayCount;
      if (totalHabits > 0 && dayCount === totalHabits) perfectDays28++;

      const ratio = totalHabits > 0 ? dayCount / totalHabits : 0;
      let level = 'level-0';
      if (dayCount > 0) {
        if (ratio < 0.4) level = 'level-1';
        else if (ratio < 0.8) level = 'level-2';
        else level = 'level-3';
      }

      const cell = document.createElement('div');
      cell.className = `heatmap-cell ${level} ${state.selectedHeatmapDate === key ? 'selected' : ''}`;
      cell.setAttribute('title', `${key}: ${dayCount}/${totalHabits} rituals`);
      cell.addEventListener('click', () => {
        state.selectedHeatmapDate = key;
        renderAnalytics();
        if (doneHabits.length === 0) {
          elements.heatmapInspector.textContent = `${key}: No rituals completed on this day.`;
        } else {
          elements.heatmapInspector.innerHTML = `<strong>${key}</strong> (${dayCount}/${totalHabits}): ${doneHabits.map(h => escapeHtml(h.name)).join(', ')}`;
        }
      });

      elements.analyticsHeatmap.appendChild(cell);
    }

    const possibleCheckins = totalHabits * 28;
    const consistency28 = possibleCheckins > 0 ? Math.round((totalCheckins28 / possibleCheckins) * 100) : 0;

    elements.analyticsConsistency.textContent = `${consistency28}%`;
    elements.analyticsTotalCheckins.textContent = `${totalCheckins28}`;
    elements.analyticsPerfectDays.textContent = `${perfectDays28}`;
    elements.analyticsHabitCount.textContent = `${totalHabits}`;

    // 2. 7-Day Velocity Bar Chart
    elements.weeklyVelocityChart.innerHTML = '';
    getLast7Days().forEach(day => {
      const count = habits.filter(h => h.history && h.history[day.key]?.completed).length;
      const pct = totalHabits > 0 ? Math.round((count / totalHabits) * 100) : 0;

      const col = document.createElement('div');
      col.className = 'velocity-col';
      col.innerHTML = `
        <span class="velocity-pct">${pct}%</span>
        <div class="velocity-bar-track" title="${day.shortDay}: ${count}/${totalHabits} (${pct}%)">
          <div class="velocity-bar-fill" style="height: ${Math.max(pct, 4)}%; opacity: ${pct === 0 ? 0.25 : 1};"></div>
        </div>
        <span class="velocity-day" style="${day.isToday ? 'color: var(--accent-primary);' : ''}">${day.shortDay}</span>
      `;
      elements.weeklyVelocityChart.appendChild(col);
    });

    // 3. Category Performance Bars
    const categories = {};
    habits.forEach(h => {
      const cat = h.category || 'Other';
      if (!categories[cat]) categories[cat] = { total: 0, completed: 0, color: h.color || '#38bdf8' };
      categories[cat].total++;
      if (h.history && h.history[state.todayKey]?.completed) categories[cat].completed++;
    });

    elements.categoryBreakdownList.innerHTML = '';
    Object.keys(categories).forEach(cat => {
      const info = categories[cat];
      const pct = Math.round((info.completed / info.total) * 100);
      const item = document.createElement('div');
      item.className = 'category-bar-item';
      item.innerHTML = `
        <div class="cat-bar-header">
          <span>${escapeHtml(cat)}</span>
          <span style="color: ${info.color}">${info.completed}/${info.total} (${pct}%)</span>
        </div>
        <div class="cat-track">
          <div class="cat-fill" style="width: ${pct}%; background: ${info.color};"></div>
        </div>
      `;
      elements.categoryBreakdownList.appendChild(item);
    });

    // 4. Top Streaks Leaderboard
    const sortedByStreak = [...habits].sort((a, b) => (b.streak || 0) - (a.streak || 0));
    elements.topStreaksList.innerHTML = '';
    sortedByStreak.slice(0, 5).forEach(h => {
      const item = document.createElement('div');
      item.className = 'streak-item';
      item.innerHTML = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background: ${h.color || '#38bdf8'};"></span>
          <span style="font-weight: 500; font-size: 13px;">${escapeHtml(h.name)}</span>
        </div>
        <span class="streak-badge">${ICONS.flame} ${h.streak || 0}d (Best: ${h.bestStreak || h.streak || 0}d)</span>
      `;
      elements.topStreaksList.appendChild(item);
    });
  }

  function renderSettingsView() {
    const user = state.data.user || {};
    const settings = state.data.settings || {};

    elements.inputUserName.value = user.name || '';
    elements.inputUserTagline.value = user.tagline || '';
    elements.inputDailyTarget.value = user.dailyTarget || 5;

    elements.toggleSound.checked = settings.soundEffects !== false;
    elements.toggleWeekStrip.checked = settings.showWeekStrip !== false;
    elements.toggleCompact.checked = !!settings.compactDensity;
    elements.toggleNotifications.checked = settings.notifications !== false;
  }

  function openHabitModal(habitToEdit = null) {
    if (habitToEdit) {
      elements.modalHabitTitle.textContent = 'Edit Habit';
      elements.btnSubmitHabit.textContent = 'Save Changes';
      elements.habitEditId.value = habitToEdit.id;
      document.getElementById('habit-name-input').value = habitToEdit.name || '';
      document.getElementById('habit-desc-input').value = habitToEdit.description || '';
      document.getElementById('habit-category-select').value = habitToEdit.category || 'Health';
      document.getElementById('habit-frequency-select').value = habitToEdit.frequency || 'Daily';
      document.getElementById('habit-time-input').value = habitToEdit.reminderTime || '09:00';

      const colorRadio = document.querySelector(`input[name="habit-color"][value="${habitToEdit.color}"]`);
      if (colorRadio) colorRadio.checked = true;
    } else {
      elements.modalHabitTitle.textContent = 'Create New Habit';
      elements.btnSubmitHabit.textContent = 'Create Habit';
      elements.habitEditId.value = '';
      elements.formNewHabit.reset();
    }

    elements.modalAddHabit.classList.remove('hidden');
    document.getElementById('habit-name-input').focus();
  }

  /* ========================================================================
     Focus Timer Controller
     ======================================================================== */
  function populateFocusHabitSelect() {
    const habits = state.data?.habits || [];
    elements.focusHabitSelect.innerHTML = habits.map(h =>
      `<option value="${escapeHtml(h.id)}">${escapeHtml(h.name)}</option>`
    ).join('');
    if (state.focus.habitId && habits.some(h => h.id === state.focus.habitId)) {
      elements.focusHabitSelect.value = state.focus.habitId;
    } else if (habits.length > 0) {
      state.focus.habitId = habits[0].id;
    }
  }

  function openFocusModal(habitId = null) {
    populateFocusHabitSelect();
    if (habitId) {
      state.focus.habitId = habitId;
      elements.focusHabitSelect.value = habitId;
    }
    updateFocusDisplay();
    elements.modalFocus.classList.remove('hidden');
  }

  function updateFocusDisplay() {
    const mins = Math.floor(state.focus.remainingSeconds / 60);
    const secs = state.focus.remainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    elements.focusTimerDisplay.textContent = formatted;

    const circumference = 2 * Math.PI * 78; // 490.08
    const progress = state.focus.totalSeconds > 0 ? state.focus.remainingSeconds / state.focus.totalSeconds : 1;
    elements.focusProgressRing.style.strokeDasharray = circumference;
    elements.focusProgressRing.style.strokeDashoffset = circumference * (1 - progress);

    elements.btnFocusLabel.textContent = state.focus.running ? `Focusing ${formatted}` : 'Focus Timer';
    elements.btnFocusToggle.textContent = state.focus.running ? 'Pause' : 'Start Focus';
    elements.focusTimerStatus.textContent = state.focus.running ? 'In Orbit' : (state.focus.remainingSeconds === 0 ? 'Complete' : 'Ready');
  }

  function toggleFocusTimer() {
    if (state.focus.running) {
      clearInterval(state.focus.intervalId);
      state.focus.running = false;
      updateFocusDisplay();
      return;
    }

    if (state.focus.remainingSeconds <= 0) {
      state.focus.remainingSeconds = state.focus.totalSeconds;
    }

    state.focus.running = true;
    updateFocusDisplay();

    state.focus.intervalId = setInterval(async () => {
      state.focus.remainingSeconds--;
      if (state.focus.remainingSeconds <= 0) {
        clearInterval(state.focus.intervalId);
        state.focus.running = false;
        state.focus.remainingSeconds = 0;
        updateFocusDisplay();
        playChime(true);
        sendDesktopNotification('Focus Session Complete!', 'Great focus sprint! Ready to mark your ritual complete.');
        showToast('Focus session finished!', 'success', 4000);
      } else {
        updateFocusDisplay();
      }
    }, 1000);
  }

  function resetFocusTimer(minutes = null) {
    clearInterval(state.focus.intervalId);
    state.focus.running = false;
    if (minutes !== null) {
      state.focus.totalSeconds = minutes * 60;
    }
    state.focus.remainingSeconds = state.focus.totalSeconds;
    updateFocusDisplay();
  }

  function setupEventListeners() {
    // Tab Navigation
    elements.navItems.forEach(btn => {
      btn.addEventListener('click', () => {
        elements.navItems.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.activeTab = btn.dataset.tab;
        elements.viewSections.forEach(s => s.classList.remove('active'));
        const target = document.getElementById(`view-${state.activeTab}`);
        if (target) target.classList.add('active');
      });
    });

    // Quick Theme Cycler in Titlebar
    elements.btnQuickTheme.addEventListener('click', () => {
      const current = state.data?.user?.theme || 'dark';
      const idx = THEMES.findIndex(t => t.id === current);
      const next = THEMES[(idx + 1) % THEMES.length];
      applyTheme(next.id, true);
    });

    // Theme Cards in Settings
    elements.themeCards.forEach(card => {
      card.addEventListener('click', () => applyTheme(card.dataset.themeChoice, true));
    });

    // Search & Filters
    elements.habitSearchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderHabitsList();
    });

    elements.habitCategoryFilter.addEventListener('change', (e) => {
      state.categoryFilter = e.target.value;
      renderHabitsList();
    });

    elements.filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        elements.filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.filter = btn.dataset.filter;
        renderHabitsList();
      });
    });

    // Habit Modal
    elements.btnOpenAddModal.addEventListener('click', () => openHabitModal(null));
    const closeModal = () => elements.modalAddHabit.classList.add('hidden');
    elements.btnCloseModal.addEventListener('click', closeModal);
    elements.btnCancelModal.addEventListener('click', closeModal);
    elements.modalAddHabit.addEventListener('click', (e) => {
      if (e.target === elements.modalAddHabit) closeModal();
    });

    elements.formNewHabit.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editId = elements.habitEditId.value;
      const name = document.getElementById('habit-name-input').value.trim();
      const description = document.getElementById('habit-desc-input').value.trim();
      const category = document.getElementById('habit-category-select').value;
      const frequency = document.getElementById('habit-frequency-select').value;
      const reminderTime = document.getElementById('habit-time-input').value;
      const colorInput = document.querySelector('input[name="habit-color"]:checked');
      const color = colorInput ? colorInput.value : '#38bdf8';

      if (!name) return;

      if (editId) {
        const existing = state.data.habits.find(h => h.id === editId);
        if (existing) {
          existing.name = name;
          existing.description = description;
          existing.category = category;
          existing.frequency = frequency;
          existing.reminderTime = reminderTime;
          existing.color = color;
        }
        closeModal();
        renderAll();
        await persistData(`Updated "${name}"`);
      } else {
        const newHabit = {
          id: `habit-${Date.now()}`,
          name,
          description,
          category,
          frequency,
          reminderTime,
          color,
          streak: 0,
          bestStreak: 0,
          createdAt: new Date().toISOString(),
          history: {}
        };
        state.data.habits.unshift(newHabit);
        closeModal();
        renderAll();
        await persistData(`Created habit "${newHabit.name}"`);
      }
    });

    // Focus Modal Events
    elements.btnOpenFocusModal.addEventListener('click', () => openFocusModal());
    const closeFocus = () => elements.modalFocus.classList.add('hidden');
    elements.btnCloseFocus.addEventListener('click', closeFocus);
    elements.modalFocus.addEventListener('click', (e) => {
      if (e.target === elements.modalFocus) closeFocus();
    });
    elements.focusHabitSelect.addEventListener('change', (e) => {
      state.focus.habitId = e.target.value;
    });
    elements.focusPresets.forEach(btn => {
      btn.addEventListener('click', () => {
        elements.focusPresets.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        resetFocusTimer(parseInt(btn.dataset.minutes, 10));
      });
    });
    elements.btnFocusToggle.addEventListener('click', toggleFocusTimer);
    elements.btnFocusReset.addEventListener('click', () => resetFocusTimer(null));
    elements.btnFocusComplete.addEventListener('click', async () => {
      const targetId = elements.focusHabitSelect.value || state.focus.habitId;
      const habit = state.data.habits.find(h => h.id === targetId);
      resetFocusTimer(null);
      closeFocus();
      if (habit && !habit.history?.[state.todayKey]?.completed) {
        await toggleHabitDate(habit.id, state.todayKey);
      } else {
        playChime(true);
        showToast('Focus session logged!', 'success');
      }
    });

    // Settings Toggles
    const bindSettingToggle = (el, key, onApply = null) => {
      el.addEventListener('change', async () => {
        if (!state.data.settings) state.data.settings = {};
        state.data.settings[key] = el.checked;
        if (onApply) onApply();
        await persistData('Preference saved', 'info');
      });
    };

    bindSettingToggle(elements.toggleSound, 'soundEffects', () => {
      if (elements.toggleSound.checked) playChime(false);
    });
    bindSettingToggle(elements.toggleWeekStrip, 'showWeekStrip', applySettingsClasses);
    bindSettingToggle(elements.toggleCompact, 'compactDensity', applySettingsClasses);
    bindSettingToggle(elements.toggleNotifications, 'notifications');

    elements.btnTestNotification.addEventListener('click', () => {
      if ('Notification' in window) {
        Notification.requestPermission().then(perm => {
          if (perm === 'granted') {
            new Notification('Orbit Habit Tracker', {
              body: `Reminders are active for ${state.data.user?.name || 'Sadia Islam'}!`
            });
            showToast('Desktop notification dispatched!', 'info');
          } else {
            showToast('Notification permission not granted by OS.', 'warning');
          }
        });
      }
    });

    // Storage & Backup Actions
    elements.btnForceSave.addEventListener('click', () => persistData('Manual storage sync successful'));

    elements.btnExportJson.addEventListener('click', () => {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.data, null, 2));
      const a = document.createElement('a');
      a.setAttribute('href', dataStr);
      a.setAttribute('download', `orbit-backup-${state.todayKey}.json`);
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Exported Orbit backup JSON', 'info');
    });

    elements.btnImportJson.addEventListener('click', () => elements.inputImportFile.click());
    elements.inputImportFile.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed || !Array.isArray(parsed.habits)) {
            throw new Error('Invalid Orbit backup schema');
          }
          state.data = parsed;
          (state.data.habits || []).forEach(recalculateStreak);
          applyTheme(state.data.user?.theme || 'dark', false);
          applySettingsClasses();
          renderAll();
          await persistData(`Imported ${parsed.habits.length} rituals from backup`);
        } catch (err) {
          showToast('Import failed: ' + err.message, 'warning');
        } finally {
          elements.inputImportFile.value = '';
        }
      };
      reader.readAsText(file);
    });

    elements.btnResetDefaults.addEventListener('click', async () => {
      if (!window.confirm('Reset all habits back to default seed data? This cannot be undone.')) return;
      if (window.electronAPI?.resetData) {
        const res = await window.electronAPI.resetData();
        if (res.success && res.data) {
          state.data = res.data;
          applyTheme(state.data.user?.theme || 'dark', false);
          applySettingsClasses();
          renderAll();
          await refreshStorageStats();
          showToast('Restored default seed data for Sadia Islam', 'info');
        }
      }
    });

    elements.btnSaveProfile.addEventListener('click', async () => {
      const newName = elements.inputUserName.value.trim();
      const newTagline = elements.inputUserTagline.value.trim();
      const newTarget = parseInt(elements.inputDailyTarget.value, 10);

      if (newName) {
        if (!state.data.user) state.data.user = {};
        state.data.user.name = newName;
        state.data.user.tagline = newTagline || 'Building unbreakable momentum';
        state.data.user.avatarText = newName.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
        state.data.user.dailyTarget = isNaN(newTarget) ? 5 : newTarget;

        renderAll();
        await persistData('Updated user profile');
      }
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  window.addEventListener('DOMContentLoaded', async () => {
    await initPlatformAndControls();
    setupEventListeners();
    await loadInitialData();
  });
})();
