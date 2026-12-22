(function (global) {
  "use strict";

  const STORAGE_KEY = "arcade_vault_state_v3";
  const TOTAL_LEVELS_PER_GAME = 50;

  function defaultState() {
    return {
      soundEnabled: true,
      lastPlayedGameId: null,
      favorites: [],
      games: {},
      history: [],
    };
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultState();
      return {
        soundEnabled: parsed.soundEnabled !== false,
        lastPlayedGameId: parsed.lastPlayedGameId || null,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        games: parsed.games && typeof parsed.games === "object" ? parsed.games : {},
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage restrictions gracefully
    }
  }

  function ensureGameRecord(state, gameId) {
    if (!state.games[gameId]) {
      state.games[gameId] = {
        completedLevels: [],
        nextLevel: 1,
        bestByLevel: {},
      };
    }
    return state.games[gameId];
  }

  function getGameProgress(gameId) {
    const state = loadState();
    const rec = ensureGameRecord(state, gameId);
    const completed = Array.isArray(rec.completedLevels) ? rec.completedLevels.slice() : [];
    const nextLevel = Math.min(TOTAL_LEVELS_PER_GAME, Math.max(1, Number(rec.nextLevel) || 1));
    return {
      completedLevels: completed,
      nextLevel,
      bestByLevel: rec.bestByLevel || {},
    };
  }

  function setLastPlayed(gameId) {
    const state = loadState();
    state.lastPlayedGameId = gameId;
    saveState(state);
  }

  function recordLevelCompletion({ gameId, gameTitle, level, stars, summary }) {
    const state = loadState();
    state.lastPlayedGameId = gameId;
    const rec = ensureGameRecord(state, gameId);

    if (!rec.completedLevels.includes(level)) {
      rec.completedLevels.push(level);
      rec.completedLevels.sort((a, b) => a - b);
    }

    let candidate = 1;
    while (candidate <= TOTAL_LEVELS_PER_GAME && rec.completedLevels.includes(candidate)) {
      candidate += 1;
    }
    rec.nextLevel = Math.min(TOTAL_LEVELS_PER_GAME, candidate);

    const prevBest = rec.bestByLevel[level];
    if (!prevBest || stars >= prevBest.stars) {
      rec.bestByLevel[level] = { stars, summary };
    }

    state.history.unshift({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      gameId,
      gameTitle,
      level,
      totalLevels: TOTAL_LEVELS_PER_GAME,
      stars,
      summary,
      completedAt: new Date().toLocaleString(),
    });
    if (state.history.length > 100) {
      state.history.length = 100;
    }

    saveState(state);
    return getGameProgress(gameId);
  }

  function resetGameToLevelOne(gameId) {
    const state = loadState();
    state.games[gameId] = {
      completedLevels: [],
      nextLevel: 1,
      bestByLevel: {},
    };
    saveState(state);
    return getGameProgress(gameId);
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
    const state = loadState();
    let cleared = 0;
    const total = gamesList.length * TOTAL_LEVELS_PER_GAME;
    gamesList.forEach((g) => {
      const rec = state.games[g.id];
      if (rec && Array.isArray(rec.completedLevels)) {
        cleared += rec.completedLevels.length;
      }
    });
    return {
      cleared,
      total,
      lastPlayedGameId: state.lastPlayedGameId,
      historyCount: state.history.length,
    };
  }

  function isSoundEnabled() {
    return loadState().soundEnabled;
  }

  function toggleSound() {
    const state = loadState();
    state.soundEnabled = !state.soundEnabled;
    saveState(state);
    return state.soundEnabled;
  }

  global.ArcadeStorage = {
    TOTAL_LEVELS_PER_GAME,
    getGameProgress,
    setLastPlayed,
    recordLevelCompletion,
    resetGameToLevelOne,
    isFavorite,
    toggleFavorite,
    getHistory,
    clearHistory,
    exportJson,
    getGlobalStats,
    isSoundEnabled,
    toggleSound,
  };
})(window);
