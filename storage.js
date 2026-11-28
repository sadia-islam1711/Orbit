/**
 * Orbit Habit Tracker - Local JSON Storage Engine
 * Persists application state locally using Node.js fs and Electron's app.getPath('userData').
 * Zero external database dependencies.
 */

const fs = require('fs');
const path = require('path');

class StorageEngine {
  constructor(userDataPath) {
    this.userDataPath = userDataPath;
    this.filePath = path.join(this.userDataPath, 'orbit-habits.json');
    this.tempFilePath = path.join(this.userDataPath, 'orbit-habits.tmp');
    this.backupFilePath = path.join(this.userDataPath, 'orbit-habits.backup.json');
    this.ensureDirectoryExists();
  }

  /**
   * Ensures the userData directory exists
   */
  ensureDirectoryExists() {
    try {
      if (!fs.existsSync(this.userDataPath)) {
        fs.mkdirSync(this.userDataPath, { recursive: true });
      }
    } catch (err) {
      console.error('[StorageEngine] Failed to create userData directory:', err);
    }
  }

  /**
   * Formats local date as YYYY-MM-DD
   */
  formatLocalDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Returns default seed data for a fresh installation
   */
  getDefaultData() {
    const today = new Date();

    const buildSeedHistory = (streakDays, includeToday, extraPatternOffset = 0) => {
      const history = {};
      const startOffset = includeToday ? 0 : 1;

      // Contiguous streak days
      for (let i = startOffset; i < startOffset + streakDays; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = this.formatLocalDate(d);
        history[key] = {
          completed: true,
          completedAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8 + (i % 11), 15).toISOString()
        };
      }

      // Earlier historical check-ins within 35-day window (with intentional gap before streak)
      for (let i = startOffset + streakDays + 1; i <= 35; i++) {
        if ((i + extraPatternOffset) % 3 !== 0) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          const key = this.formatLocalDate(d);
          history[key] = {
            completed: true,
            completedAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9 + (i % 10), 30).toISOString()
          };
        }
      }

      return history;
    };

    return {
      version: '1.0.0',
      lastModified: new Date().toISOString(),
      user: {
        name: 'Sadia Islam',
        tagline: 'Building unbreakable momentum',
        avatarText: 'SI',
        dailyTarget: 5,
        theme: 'dark'
      },
      habits: [
        {
          id: 'habit-1',
          name: 'Morning Mindfulness',
          description: '15 minutes guided breathwork & meditation',
          category: 'Mindfulness',
          color: '#818cf8',
          icon: 'brain',
          streak: 14,
          bestStreak: 21,
          frequency: 'Daily',
          targetDaysPerWeek: 7,
          reminderTime: '07:30',
          createdAt: '2026-10-10T07:00:00.000Z',
          history: buildSeedHistory(14, true, 0)
        },
        {
          id: 'habit-2',
          name: 'Hydrate 2.5 Liters',
          description: 'Drink fresh water throughout active hours',
          category: 'Health',
          color: '#38bdf8',
          icon: 'droplet',
          streak: 22,
          bestStreak: 22,
          frequency: 'Daily',
          targetDaysPerWeek: 7,
          reminderTime: '11:00',
          createdAt: '2026-10-01T08:00:00.000Z',
          history: buildSeedHistory(22, true, 1)
        },
        {
          id: 'habit-3',
          name: 'Deep Work Sprint (90m)',
          description: 'Zero distractions, full focus flow state',
          category: 'Productivity',
          color: '#f59e0b',
          icon: 'flame',
          streak: 6,
          bestStreak: 12,
          frequency: 'Weekdays',
          targetDaysPerWeek: 5,
          reminderTime: '09:30',
          createdAt: '2026-10-15T09:00:00.000Z',
          history: buildSeedHistory(6, false, 2)
        },
        {
          id: 'habit-4',
          name: 'Read 20 Pages',
          description: 'Books on software architecture, design, and philosophy',
          category: 'Learning',
          color: '#10b981',
          icon: 'book',
          streak: 18,
          bestStreak: 30,
          frequency: 'Daily',
          targetDaysPerWeek: 7,
          reminderTime: '21:00',
          createdAt: '2026-10-05T20:00:00.000Z',
          history: buildSeedHistory(18, false, 0)
        },
        {
          id: 'habit-5',
          name: 'Evening Mobility & Stretch',
          description: 'Posture reset, neck & shoulder release',
          category: 'Fitness',
          color: '#f43f5e',
          icon: 'activity',
          streak: 4,
          bestStreak: 10,
          frequency: 'Daily',
          targetDaysPerWeek: 7,
          reminderTime: '21:45',
          createdAt: '2026-10-20T21:00:00.000Z',
          history: buildSeedHistory(4, false, 1)
        }
      ],
      settings: {
        notifications: true,
        soundEffects: true,
        compactDensity: false,
        showWeekStrip: true
      }
    };
  }

  /**
   * Loads data from disk or seeds default if non-existent / corrupted
   */
  async load() {
    try {
      this.ensureDirectoryExists();

      if (!fs.existsSync(this.filePath)) {
        const initialData = this.getDefaultData();
        await this.save(initialData);
        return { success: true, data: initialData, isNew: true };
      }

      const raw = await fs.promises.readFile(this.filePath, 'utf-8');
      const data = JSON.parse(raw);

      if (!data || typeof data !== 'object' || !Array.isArray(data.habits)) {
        throw new Error('Corrupted data structure');
      }

      // Migrate untouched placeholder profile name if present from earlier prototype
      if (data.user && data.user.name === 'Alex Mercer') {
        data.user.name = 'Sadia Islam';
        data.user.avatarText = 'SI';
        await this.save(data);
      }

      // Ensure settings defaults exist
      data.settings = {
        notifications: true,
        soundEffects: true,
        compactDensity: false,
        showWeekStrip: true,
        ...(data.settings || {})
      };

      if (data.user && !data.user.theme) {
        data.user.theme = 'dark';
      }

      return { success: true, data, isNew: false };
    } catch (err) {
      console.error('[StorageEngine] Error reading data file:', err);

      if (fs.existsSync(this.backupFilePath)) {
        try {
          const rawBackup = await fs.promises.readFile(this.backupFilePath, 'utf-8');
          const backupData = JSON.parse(rawBackup);
          return { success: true, data: backupData, recovered: true };
        } catch (backupErr) {
          console.error('[StorageEngine] Backup recovery failed:', backupErr);
        }
      }

      const fallback = this.getDefaultData();
      return { success: false, data: fallback, error: err.message };
    }
  }

  /**
   * Resets local data cleanly back to default seed state
   */
  async reset() {
    const initialData = this.getDefaultData();
    const saveRes = await this.save(initialData);
    return { ...saveRes, data: initialData };
  }

  /**
   * Atomic save to prevent corruption on crash or abrupt exit
   */
  async save(data) {
    try {
      this.ensureDirectoryExists();

      const payload = {
        ...data,
        lastModified: new Date().toISOString()
      };

      const jsonStr = JSON.stringify(payload, null, 2);

      await fs.promises.writeFile(this.tempFilePath, jsonStr, 'utf-8');

      if (fs.existsSync(this.filePath)) {
        try {
          await fs.promises.copyFile(this.filePath, this.backupFilePath);
        } catch (bErr) {
          // Non-critical backup skip
        }
      }

      await fs.promises.rename(this.tempFilePath, this.filePath);

      return {
        success: true,
        path: this.filePath,
        bytes: Buffer.byteLength(jsonStr, 'utf-8'),
        timestamp: payload.lastModified
      };
    } catch (err) {
      console.error('[StorageEngine] Failed to save data atomically:', err);
      try {
        if (fs.existsSync(this.tempFilePath)) {
          await fs.promises.unlink(this.tempFilePath);
        }
      } catch (cleanErr) {}

      return { success: false, error: err.message };
    }
  }

  /**
   * Returns storage stats for the Settings view
   */
  getStats() {
    try {
      const exists = fs.existsSync(this.filePath);
      let sizeBytes = 0;
      let mtime = null;

      if (exists) {
        const stat = fs.statSync(this.filePath);
        sizeBytes = stat.size;
        mtime = stat.mtime;
      }

      return {
        exists,
        filePath: this.filePath,
        userDataPath: this.userDataPath,
        sizeBytes,
        lastModified: mtime
      };
    } catch (err) {
      return {
        exists: false,
        filePath: this.filePath,
        userDataPath: this.userDataPath,
        error: err.message
      };
    }
  }
}

module.exports = StorageEngine;
