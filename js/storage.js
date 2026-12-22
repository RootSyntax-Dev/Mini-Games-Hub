(function (global) {
  "use strict";

  const V4_KEY = "arcade_vault_state_v4";
  const V3_KEY = "arcade_vault_state_v3";
  const V2_KEY = "arcade_vault_state_v2";
  const SCHEMA_VERSION = 4;
  const TOTAL_LEVELS_PER_GAME = 50;

  const ACHIEVEMENTS = [
    { id: "first_victory", name: "First Victory", desc: "Complete your very first level in any game.", xp: 50, icon: "trophy", check: (m) => m.totalCleared >= 1, progress: (m) => ({ current: Math.min(1, m.totalCleared), target: 1 }) },
    { id: "getting_started", name: "Getting Started", desc: "Complete 10 levels across any games.", xp: 100, icon: "spark", check: (m) => m.totalCleared >= 10, progress: (m) => ({ current: Math.min(10, m.totalCleared), target: 10 }) },
    { id: "logic_master", name: "Puzzle Master", desc: "Complete 50 Puzzle levels.", xp: 200, icon: "brain", check: (m) => m.byGroup.puzzle >= 50, progress: (m) => ({ current: Math.min(50, m.byGroup.puzzle), target: 50 }) },
    { id: "memory_expert", name: "Memory Expert", desc: "Complete 50 Word & Memory levels.", xp: 200, icon: "cards", check: (m) => m.byGroup.memory >= 50, progress: (m) => ({ current: Math.min(50, m.byGroup.memory), target: 50 }) },
    { id: "arcade_legend", name: "Arcade Legend", desc: "Complete 50 Arcade levels.", xp: 200, icon: "bolt", check: (m) => m.byGroup.arcade >= 50, progress: (m) => ({ current: Math.min(50, m.byGroup.arcade), target: 50 }) },
    { id: "perfectionist", name: "Perfectionist", desc: "Earn 3 stars on 10 different levels.", xp: 150, icon: "star", check: (m) => m.threeStarLevels >= 10, progress: (m) => ({ current: Math.min(10, m.threeStarLevels), target: 10 }) },
    { id: "explorer", name: "Explorer", desc: "Complete at least 1 level in all 40 games.", xp: 350, icon: "compass", check: (m) => m.gamesClearedAtLeastOne >= 40, progress: (m) => ({ current: Math.min(40, m.gamesClearedAtLeastOne), target: 40 }) },
    { id: "dedicated", name: "Dedicated Player", desc: "Complete 100 levels total.", xp: 300, icon: "medal", check: (m) => m.totalCleared >= 100, progress: (m) => ({ current: Math.min(100, m.totalCleared), target: 100 }) },
    { id: "master_gamer", name: "Master Gamer", desc: "Complete 250 levels total.", xp: 400, icon: "crown", check: (m) => m.totalCleared >= 250, progress: (m) => ({ current: Math.min(250, m.totalCleared), target: 250 }) },
    { id: "ultimate_champion", name: "Ultimate Champion", desc: "Complete all 2,000 arcade levels.", xp: 1500, icon: "flame", check: (m) => m.totalCleared >= 2000, progress: (m) => ({ current: Math.min(2000, m.totalCleared), target: 2000 }) },
    { id: "daily_habit", name: "Daily Challenger", desc: "Complete 3 Daily Challenges.", xp: 150, icon: "calendar", check: (m) => m.dailyCompletedCount >= 3, progress: (m) => ({ current: Math.min(3, m.dailyCompletedCount), target: 3 }) },
    { id: "century_stars", name: "Star Collector", desc: "Collect 100 total stars across levels.", xp: 150, icon: "gem", check: (m) => m.totalStars >= 100, progress: (m) => ({ current: Math.min(100, m.totalStars), target: 100 }) },
  ];

  function getLocalDateStr(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      profile: {
        name: "Player One",
        avatarId: "ninja",
        customAvatar: null,
        xp: 0,
        pinnedAchievements: [],
        createdAt: getLocalDateStr(),
        tutorialsSeen: [],
      },
      settings: {
        soundEnabled: true,
        musicEnabled: false,
        masterVolume: 80,
        sfxVolume: 85,
        musicVolume: 65,
        reducedMotion: false,
        showKeyHints: true,
        showTutorials: true,
        showTouchDpad: false,
        confirmExit: true,
        libraryView: "grid",
      },
      lastPlayedGameId: null,
      favorites: [],
      games: {},
      history: [],
      recentEvents: [],
      achievements: {},
      daily: {
        completedDates: [],
        streak: 0,
        bestStreak: 0,
        lastDate: null,
      },
      stats: {
        totalSessions: 0,
        wins: 0,
        losses: 0,
        totalPlaySeconds: 0,
        dailyActivity: {},
      },
    };
  }

  function clampVol(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function sanitizeGamesMap(rawGames) {
    const clean = {};
    if (!rawGames || typeof rawGames !== "object") return clean;
    Object.keys(rawGames).forEach((gid) => {
      const r = rawGames[gid];
      if (!r || typeof r !== "object") return;
      const done = Array.isArray(r.completedLevels)
        ? Array.from(new Set(r.completedLevels.map(Number).filter((n) => n >= 1 && n <= TOTAL_LEVELS_PER_GAME))).sort((a, b) => a - b)
        : [];
      let nextLv = 1;
      while (nextLv <= TOTAL_LEVELS_PER_GAME && done.includes(nextLv)) nextLv += 1;
      nextLv = Math.min(TOTAL_LEVELS_PER_GAME, nextLv);
      clean[gid] = {
        completedLevels: done,
        nextLevel: Number(r.nextLevel) >= 1 && Number(r.nextLevel) <= TOTAL_LEVELS_PER_GAME ? Math.max(nextLv, Number(r.nextLevel)) : nextLv,
        bestByLevel: r.bestByLevel && typeof r.bestByLevel === "object" ? r.bestByLevel : {},
        personalBest: r.personalBest && typeof r.personalBest === "object" ? r.personalBest : { bestSec: null },
        attempts: Math.max(done.length, Number(r.attempts) || 0),
        wins: Math.max(done.length, Number(r.wins) || 0),
        lastPlayedAt: r.lastPlayedAt || null,
      };
    });
    return clean;
  }

  function normalizeState(parsed) {
    const base = defaultState();
    if (!parsed || typeof parsed !== "object") return base;

    if (parsed.profile && typeof parsed.profile === "object") {
      base.profile.name = String(parsed.profile.name || "Player One").slice(0, 24);
      base.profile.avatarId = String(parsed.profile.avatarId || "ninja");
      if (typeof parsed.profile.customAvatar === "string" && parsed.profile.customAvatar.startsWith("data:image/") && parsed.profile.customAvatar.length <= 65000) {
        base.profile.customAvatar = parsed.profile.customAvatar;
      }
      base.profile.xp = Math.max(0, Number(parsed.profile.xp) || 0);
      base.profile.pinnedAchievements = Array.isArray(parsed.profile.pinnedAchievements)
        ? parsed.profile.pinnedAchievements.slice(0, 3)
        : [];
      base.profile.createdAt = typeof parsed.profile.createdAt === "string" && parsed.profile.createdAt
        ? parsed.profile.createdAt
        : base.profile.createdAt;
      base.profile.tutorialsSeen = Array.isArray(parsed.profile.tutorialsSeen)
        ? Array.from(new Set(parsed.profile.tutorialsSeen.map(String)))
        : [];
    }

    if (parsed.settings && typeof parsed.settings === "object") {
      base.settings.soundEnabled = parsed.settings.soundEnabled !== false;
      base.settings.musicEnabled = Boolean(parsed.settings.musicEnabled);
      base.settings.masterVolume = clampVol(parsed.settings.masterVolume, 80);
      base.settings.sfxVolume = clampVol(parsed.settings.sfxVolume, 85);
      base.settings.musicVolume = clampVol(parsed.settings.musicVolume, 65);
      base.settings.reducedMotion = Boolean(parsed.settings.reducedMotion);
      base.settings.showKeyHints = parsed.settings.showKeyHints !== false;
      base.settings.showTutorials = parsed.settings.showTutorials !== false;
      base.settings.showTouchDpad = Boolean(parsed.settings.showTouchDpad);
      base.settings.confirmExit = parsed.settings.confirmExit !== false;
      base.settings.libraryView = parsed.settings.libraryView === "list" ? "list" : "grid";
    } else if (typeof parsed.soundEnabled === "boolean") {
      // Migrated from V3 top-level boolean
      base.settings.soundEnabled = parsed.soundEnabled;
    }

    base.lastPlayedGameId = parsed.lastPlayedGameId || null;
    base.favorites = Array.isArray(parsed.favorites) ? Array.from(new Set(parsed.favorites.map(String))) : [];
    base.games = sanitizeGamesMap(parsed.games);
    base.history = Array.isArray(parsed.history) ? parsed.history.slice(0, 100) : [];
    base.recentEvents = Array.isArray(parsed.recentEvents) ? parsed.recentEvents.slice(0, 40) : [];
    base.achievements = parsed.achievements && typeof parsed.achievements === "object" ? parsed.achievements : {};

    if (parsed.daily && typeof parsed.daily === "object") {
      base.daily.completedDates = Array.isArray(parsed.daily.completedDates) ? parsed.daily.completedDates.slice(-365) : [];
      base.daily.streak = Math.max(0, Number(parsed.daily.streak) || 0);
      base.daily.bestStreak = Math.max(base.daily.streak, Number(parsed.daily.bestStreak) || 0);
      base.daily.lastDate = parsed.daily.lastDate || null;
    }

    if (parsed.stats && typeof parsed.stats === "object") {
      base.stats.totalSessions = Math.max(0, Number(parsed.stats.totalSessions) || 0);
      base.stats.wins = Math.max(0, Number(parsed.stats.wins) || 0);
      base.stats.losses = Math.max(0, Number(parsed.stats.losses) || 0);
      base.stats.totalPlaySeconds = Math.max(0, Number(parsed.stats.totalPlaySeconds) || 0);
      base.stats.dailyActivity = parsed.stats.dailyActivity && typeof parsed.stats.dailyActivity === "object"
        ? parsed.stats.dailyActivity
        : {};
    }

    return base;
  }

  function migrateFromLegacy() {
    for (const legacyKey of [V3_KEY, V2_KEY]) {
      try {
        const raw = global.localStorage.getItem(legacyKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") continue;
        const migrated = normalizeState(parsed);

        // Award baseline XP & achievements once from existing completed levels
        let retroXp = 0;
        let clearedTotal = 0;
        Object.values(migrated.games).forEach((rec) => {
          rec.completedLevels.forEach((lv) => {
            clearedTotal += 1;
            const best = rec.bestByLevel[lv];
            const bonus = best && best.stars === 3 ? 25 : 0;
            retroXp += 50 + lv * 2 + bonus;
          });
        });
        migrated.profile.xp = Math.max(migrated.profile.xp, retroXp);
        migrated.stats.wins = Math.max(migrated.stats.wins, clearedTotal);
        migrated.stats.totalSessions = Math.max(migrated.stats.totalSessions, clearedTotal);
        saveState(migrated);
        return migrated;
      } catch (_) {
        // Ignore corrupt legacy data gracefully
      }
    }
    return null;
  }

  function loadState() {
    try {
      const rawV4 = global.localStorage.getItem(V4_KEY);
      if (rawV4) {
        return normalizeState(JSON.parse(rawV4));
      }
      const migrated = migrateFromLegacy();
      if (migrated) return migrated;
      return defaultState();
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      state.schemaVersion = SCHEMA_VERSION;
      global.localStorage.setItem(V4_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors gracefully
    }
  }

  function ensureGameRecord(state, gameId) {
    if (!state.games[gameId]) {
      state.games[gameId] = {
        completedLevels: [],
        nextLevel: 1,
        bestByLevel: {},
        personalBest: { bestSec: null },
        attempts: 0,
        wins: 0,
        lastPlayedAt: null,
      };
    }
    return state.games[gameId];
  }

  function xpForLevelThreshold(level) {
    if (level <= 1) return 0;
    let total = 0;
    for (let l = 1; l < level; l++) {
      total += 100 + (l - 1) * 60;
    }
    return total;
  }

  function getPlayerLevelInfo(xpVal) {
    const xp = Math.max(0, Number(xpVal) || 0);
    let level = 1;
    while (xp >= xpForLevelThreshold(level + 1) && level < 100) {
      level += 1;
    }
    const currFloor = xpForLevelThreshold(level);
    const nextCeil = xpForLevelThreshold(level + 1);
    const span = Math.max(1, nextCeil - currFloor);
    const into = xp - currFloor;
    return {
      level,
      xp,
      currentLevelXp: into,
      nextLevelXp: span,
      progressPct: Math.min(100, Math.round((into / span) * 100)),
    };
  }

  function computeMetrics(state, gamesList) {
    const list = gamesList || global.ArcadeCatalog || global.ArcadeGames || [];
    const groupMap = {};
    list.forEach((g) => { groupMap[g.id] = g.group; });

    let totalCleared = 0;
    let totalStars = 0;
    let threeStarLevels = 0;
    let gamesClearedAtLeastOne = 0;
    const byGroup = { memory: 0, puzzle: 0, board: 0, arcade: 0 };

    Object.keys(state.games).forEach((gid) => {
      const rec = state.games[gid];
      const count = Array.isArray(rec.completedLevels) ? rec.completedLevels.length : 0;
      if (count > 0) gamesClearedAtLeastOne += 1;
      totalCleared += count;
      const rawGrp = groupMap[gid];
      const grp = rawGrp === "logic" ? "puzzle" : rawGrp;
      if (grp && Object.prototype.hasOwnProperty.call(byGroup, grp)) {
        byGroup[grp] += count;
      }
      if (rec.bestByLevel) {
        Object.values(rec.bestByLevel).forEach((b) => {
          const st = Number(b && b.stars) || 0;
          totalStars += st;
          if (st >= 3) threeStarLevels += 1;
        });
      }
    });

    return {
      totalCleared,
      totalStars,
      threeStarLevels,
      gamesClearedAtLeastOne,
      byGroup,
      dailyCompletedCount: state.daily.completedDates.length,
    };
  }

  function evaluateAchievementsInPlace(state, gamesList) {
    const metrics = computeMetrics(state, gamesList);
    const unlockedNow = [];
    const today = new Date().toLocaleDateString();

    ACHIEVEMENTS.forEach((ach) => {
      if (state.achievements[ach.id] && state.achievements[ach.id].unlockedAt) return;
      if (ach.check(metrics)) {
        state.achievements[ach.id] = { unlockedAt: today };
        state.profile.xp += ach.xp;
        unlockedNow.push(ach);
      }
    });
    return unlockedNow;
  }

  function syncAchievements(gamesList) {
    const state = loadState();
    const newly = evaluateAchievementsInPlace(state, gamesList);
    if (newly.length > 0) saveState(state);
    return newly;
  }

  function getAchievements(gamesList) {
    const state = loadState();
    const metrics = computeMetrics(state, gamesList);
    return ACHIEVEMENTS.map((ach) => {
      const saved = state.achievements[ach.id];
      const unlocked = Boolean((saved && saved.unlockedAt) || ach.check(metrics));
      const prog = typeof ach.progress === "function"
        ? ach.progress(metrics)
        : { current: unlocked ? 1 : 0, target: 1 };
      const pct = unlocked ? 100 : Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));
      return {
        ...ach,
        unlocked,
        unlockedAt: saved && saved.unlockedAt ? saved.unlockedAt : null,
        progressCurrent: unlocked ? prog.target : prog.current,
        progressTarget: prog.target,
        progressPct: pct,
      };
    });
  }

  function getDailyChallenge(gamesList, customDateStr) {
    const list = gamesList && gamesList.length ? gamesList : (global.ArcadeCatalog || global.ArcadeGames || []);
    const dateStr = customDateStr || getLocalDateStr();
    const state = loadState();
    if (!list.length) return null;

    // Deterministic daily hash from YYYY-MM-DD
    let hash = 2166136261;
    for (let i = 0; i < dateStr.length; i++) {
      hash ^= dateStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }

    const game = list[hash % list.length];
    const targetLevel = 1 + ((hash >>> 8) % 20); // Fair Lv 1-20 daily challenge
    const completedToday = state.daily.completedDates.includes(dateStr);

    return {
      date: dateStr,
      gameId: game.id,
      game,
      level: targetLevel,
      rewardXp: 120,
      completedToday,
      streak: state.daily.streak,
      bestStreak: state.daily.bestStreak,
    };
  }

  function getGameOfTheDay(gamesList, customDateStr) {
    const list = gamesList && gamesList.length ? gamesList : (global.ArcadeCatalog || global.ArcadeGames || []);
    if (!list.length) return null;
    const dateStr = customDateStr || getLocalDateStr();
    let hash = 0;
    for (let i = 0; i < dateStr.length; i++) {
      hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
    }
    return list[(hash + 5) % list.length];
  }

  function getGameProgress(gameId) {
    const state = loadState();
    const rec = ensureGameRecord(state, gameId);
    return {
      completedLevels: rec.completedLevels.slice(),
      nextLevel: Math.min(TOTAL_LEVELS_PER_GAME, Math.max(1, Number(rec.nextLevel) || 1)),
      bestByLevel: rec.bestByLevel || {},
      personalBest: rec.personalBest || { bestSec: null },
      attempts: rec.attempts || 0,
      wins: rec.wins || rec.completedLevels.length || 0,
      lastPlayedAt: rec.lastPlayedAt || null,
    };
  }

  function setLastPlayed(gameId) {
    const state = loadState();
    state.lastPlayedGameId = gameId;
    const rec = ensureGameRecord(state, gameId);
    rec.lastPlayedAt = Date.now();
    saveState(state);
  }

  function recordPlayResult({
    gameId,
    gameTitle,
    level,
    won,
    stars = 0,
    summary = "",
    elapsedSec = 0,
    isPractice = false,
    isDailyChallenge = false,
    gamesList = null,
  }) {
    const state = loadState();
    const oldPlayerLevel = getPlayerLevelInfo(state.profile.xp).level;
    const today = getLocalDateStr();
    const cleanSecs = Math.max(0, Math.round(Number(elapsedSec) || 0));

    state.lastPlayedGameId = gameId;
    state.stats.totalSessions += 1;
    state.stats.totalPlaySeconds += cleanSecs;
    state.stats.dailyActivity[today] = (state.stats.dailyActivity[today] || 0) + 1;

    const rec = ensureGameRecord(state, gameId);
    rec.attempts += 1;
    rec.lastPlayedAt = Date.now();

    let xpEarned = 0;
    let dailyCompletedNow = false;

    if (won) {
      state.stats.wins += 1;
      rec.wins = (rec.wins || 0) + 1;
      const alreadyCleared = rec.completedLevels.includes(level);

      if (!alreadyCleared) {
        rec.completedLevels.push(level);
        rec.completedLevels.sort((a, b) => a - b);
        xpEarned += 50 + level * 2 + (stars === 3 ? 25 : 0);
      }

      if (!isPractice) {
        let candidate = 1;
        while (candidate <= TOTAL_LEVELS_PER_GAME && rec.completedLevels.includes(candidate)) {
          candidate += 1;
        }
        rec.nextLevel = Math.min(TOTAL_LEVELS_PER_GAME, candidate);
      }

      const prevBest = rec.bestByLevel[level];
      if (!prevBest || stars >= prevBest.stars) {
        rec.bestByLevel[level] = { stars, summary };
      }

      if (cleanSecs > 0 && (rec.personalBest.bestSec === null || cleanSecs < rec.personalBest.bestSec)) {
        rec.personalBest.bestSec = cleanSecs;
      }

      // Daily Challenge bonus (strictly once per local date)
      const challenge = getDailyChallenge(gamesList, today);
      const matchesDaily =
        isDailyChallenge ||
        (challenge && challenge.gameId === gameId && challenge.level === level);
      if (matchesDaily && !state.daily.completedDates.includes(today)) {
        const prevDate = state.daily.lastDate;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yestStr = getLocalDateStr(yesterday);

        state.daily.streak = prevDate === yestStr ? state.daily.streak + 1 : 1;
        state.daily.bestStreak = Math.max(state.daily.bestStreak, state.daily.streak);
        state.daily.lastDate = today;
        state.daily.completedDates.push(today);
        xpEarned += 120;
        dailyCompletedNow = true;
      }

      state.history.unshift({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        gameId,
        gameTitle,
        level,
        totalLevels: TOTAL_LEVELS_PER_GAME,
        stars,
        summary,
        elapsedSec: cleanSecs,
        xpEarned,
        completedTs: Date.now(),
        completedAt: new Date().toLocaleString(),
      });
      if (state.history.length > 100) state.history.length = 100;
    } else {
      state.stats.losses += 1;
    }

    state.profile.xp += xpEarned;
    const newlyUnlocked = evaluateAchievementsInPlace(state, gamesList);
    newlyUnlocked.forEach((a) => { xpEarned += a.xp; });

    const newLevelInfo = getPlayerLevelInfo(state.profile.xp);
    const stamp = new Date().toLocaleDateString();
    if (!Array.isArray(state.recentEvents)) state.recentEvents = [];
    if (won) {
      state.recentEvents.unshift({ type: "win", text: `Completed Level ${level} in ${gameTitle}`, meta: `${stars}★${summary ? " · " + summary : ""}`, date: stamp });
    }
    if (dailyCompletedNow) {
      state.recentEvents.unshift({ type: "daily", text: `Completed Daily Challenge (${gameTitle} Lv ${level})`, meta: "+120 Bonus XP", date: stamp });
    }
    newlyUnlocked.forEach((a) => {
      state.recentEvents.unshift({ type: "badge", text: `Unlocked Badge: ${a.name}`, meta: `+${a.xp} XP`, date: stamp });
    });
    if (newLevelInfo.level > oldPlayerLevel) {
      state.recentEvents.unshift({ type: "levelup", text: `Reached Player Level ${newLevelInfo.level}`, meta: `${newLevelInfo.xp} Total XP`, date: stamp });
    }
    if (state.recentEvents.length > 40) state.recentEvents.length = 40;

    saveState(state);

    return {
      progress: getGameProgress(gameId),
      xpEarned,
      leveledUp: newLevelInfo.level > oldPlayerLevel,
      playerLevel: newLevelInfo.level,
      newlyUnlockedAchievements: newlyUnlocked,
      dailyCompletedNow,
    };
  }

  // Backward-compatible wrapper
  function recordLevelCompletion(opts) {
    return recordPlayResult({ ...opts, won: true }).progress;
  }

  function resetGameToLevelOne(gameId) {
    const state = loadState();
    state.games[gameId] = {
      completedLevels: [],
      nextLevel: 1,
      bestByLevel: {},
      personalBest: { bestSec: null },
      attempts: 0,
      wins: 0,
      lastPlayedAt: null,
    };
    saveState(state);
    return getGameProgress(gameId);
  }

  function resetPreferences() {
    const state = loadState();
    state.settings = defaultState().settings;
    saveState(state);
    return { ...state.settings };
  }

  function hasSeenTutorial(gameId) {
    const state = loadState();
    return Array.isArray(state.profile.tutorialsSeen) && state.profile.tutorialsSeen.includes(gameId);
  }

  function markTutorialSeen(gameId) {
    const state = loadState();
    if (!Array.isArray(state.profile.tutorialsSeen)) state.profile.tutorialsSeen = [];
    if (!state.profile.tutorialsSeen.includes(gameId)) {
      state.profile.tutorialsSeen.push(gameId);
      saveState(state);
    }
  }

  function resetTutorials() {
    const state = loadState();
    state.profile.tutorialsSeen = [];
    saveState(state);
  }

  function getRecentEvents() {
    return loadState().recentEvents || [];
  }

  function resetAllData() {
    const fresh = defaultState();
    saveState(fresh);
    return fresh;
  }

  function validateBackupPayload(rawJson) {
    let parsed;
    try {
      parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
    } catch (_) {
      return { ok: false, error: "Invalid JSON syntax." };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Backup root must be a JSON object." };
    }
    if (!parsed.games || typeof parsed.games !== "object") {
      return { ok: false, error: "Missing valid 'games' object in backup." };
    }
    const clean = normalizeState(parsed);
    return { ok: true, state: clean };
  }

  function importBackup(rawJson) {
    const check = validateBackupPayload(rawJson);
    if (!check.ok) return check;
    saveState(check.state);
    return { ok: true };
  }

  function getProfile() {
    const state = loadState();
    return {
      ...state.profile,
      levelInfo: getPlayerLevelInfo(state.profile.xp),
    };
  }

  function updateProfile({ name, avatarId, customAvatar }) {
    const state = loadState();
    if (typeof name === "string" && name.trim()) {
      state.profile.name = name.trim().slice(0, 24);
    }
    if (typeof avatarId === "string" && avatarId) {
      state.profile.avatarId = avatarId;
    }
    if (customAvatar === null) {
      state.profile.customAvatar = null;
    } else if (typeof customAvatar === "string" && customAvatar.startsWith("data:image/") && customAvatar.length <= 65000) {
      state.profile.customAvatar = customAvatar;
    }
    saveState(state);
    return getProfile();
  }

  function togglePinnedAchievement(achId) {
    const state = loadState();
    const list = state.profile.pinnedAchievements;
    const idx = list.indexOf(achId);
    if (idx >= 0) list.splice(idx, 1);
    else {
      if (list.length >= 3) list.shift();
      list.push(achId);
    }
    saveState(state);
    return list.slice();
  }

  function getSettings() {
    return { ...loadState().settings };
  }

  function updateSetting(key, value) {
    const state = loadState();
    if (Object.prototype.hasOwnProperty.call(state.settings, key)) {
      state.settings[key] = value;
      saveState(state);
    }
    return { ...state.settings };
  }

  function isFavorite(gameId) {
    return loadState().favorites.includes(gameId);
  }

  function toggleFavorite(gameId) {
    const state = loadState();
    const idx = state.favorites.indexOf(gameId);
    if (idx >= 0) state.favorites.splice(idx, 1);
    else state.favorites.push(gameId);
    saveState(state);
    return idx < 0;
  }

  function getHistory() {
    return loadState().history;
  }

  function clearHistory() {
    const state = loadState();
    state.history = [];
    saveState(state);
  }

  function exportJson() {
    return JSON.stringify(loadState(), null, 2);
  }

  function getGlobalStats(gamesList) {
    const list = gamesList || global.ArcadeCatalog || global.ArcadeGames || [];
    const state = loadState();
    const metrics = computeMetrics(state, list);
    const totalLevels = list.length * TOTAL_LEVELS_PER_GAME;

    // Determine favorite/most-played game
    let topGameId = null;
    let topCount = 0;
    list.forEach((g) => {
      const rec = state.games[g.id];
      const cnt = rec ? rec.completedLevels.length : 0;
      if (cnt > topCount) {
        topCount = cnt;
        topGameId = g.id;
      }
    });

    return {
      cleared: metrics.totalCleared,
      total: totalLevels,
      pct: totalLevels > 0 ? Math.round((metrics.totalCleared / totalLevels) * 100) : 0,
      totalStars: metrics.totalStars,
      byGroup: metrics.byGroup,
      gamesClearedAtLeastOne: metrics.gamesClearedAtLeastOne,
      topGameId,
      lastPlayedGameId: state.lastPlayedGameId,
      historyCount: state.history.length,
      stats: { ...state.stats },
      daily: { ...state.daily },
      profile: getProfile(),
    };
  }

  function isSoundEnabled() {
    return loadState().settings.soundEnabled;
  }

  function toggleSound() {
    const s = getSettings();
    return updateSetting("soundEnabled", !s.soundEnabled).soundEnabled;
  }

  function isMusicEnabled() {
    return loadState().settings.musicEnabled;
  }

  function toggleMusic() {
    const s = getSettings();
    return updateSetting("musicEnabled", !s.musicEnabled).musicEnabled;
  }

  global.ArcadeStorage = {
    SCHEMA_VERSION,
    TOTAL_LEVELS_PER_GAME,
    ACHIEVEMENTS,
    getLocalDateStr,
    getPlayerLevelInfo,
    getGameProgress,
    setLastPlayed,
    recordPlayResult,
    recordLevelCompletion,
    resetGameToLevelOne,
    resetPreferences,
    resetAllData,
    hasSeenTutorial,
    markTutorialSeen,
    resetTutorials,
    getRecentEvents,
    validateBackupPayload,
    importBackup,
    exportJson,
    getProfile,
    updateProfile,
    togglePinnedAchievement,
    getSettings,
    updateSetting,
    getAchievements,
    syncAchievements,
    getDailyChallenge,
    getGameOfTheDay,
    isFavorite,
    toggleFavorite,
    getHistory,
    clearHistory,
    getGlobalStats,
    isSoundEnabled,
    toggleSound,
    isMusicEnabled,
    toggleMusic,
  };
})(window);
