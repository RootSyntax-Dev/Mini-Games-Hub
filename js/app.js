(function (global) {
  "use strict";

  const games = global.ArcadeGames || [];
  const Storage = global.ArcadeStorage;
  const Sound = global.ArcadeSound;
  const Icons = global.ArcadeIcons;
  const Guides = global.ArcadeGuides;

  const GAME_INSTRUCTIONS = {
    "block-drop": "Rotate & slide falling blocks to clear lines. Space hard-drops; C holds a piece.",
    "sudoku-vault": "Fill each row, column, and sub-box cleanly without repeating digits. Use ✏️ Notes for guesses.",
    "card-match": "Click cards to flip pairs. Use the 1-second Quick Peek once per level when stuck.",
    "merge-numbers": "Slide tiles with Arrow keys, WASD, or swipe. Merge numbers upward toward 2048 & 4096!",
    "sliding-puzzle": "Tap any tile aligned with the blank space (or swipe/Arrows) to order 1–N cleanly.",
    "pattern-memory": "Watch the glowing sequence and click pads back in exact order. Don't tap during Watch phase.",
    "minesweeper": "Left-click reveals tiles; Right-click or Flag Mode marks mines. Click revealed numbers to chord-reveal.",
    "code-breaker": "Click a slot or pick a color below, then Submit. Green peg = exact spot, Amber = wrong spot.",
    "snake-arcade": "Press Arrow/WASD or Swipe to steer. Collect glowing orbs while avoiding walls, barriers, and your tail.",
    "whack-goblin": "Bonk Goblins (+1) and Golden Kings (+3) fast. Avoid Bombs (-2) before time expires!",
    "brick-breaker": "Steer paddle with drag or Arrow/AD keys. Catch WIDE, MULTI-ball, and +1♥ drops!",
    "flappy-dodge": "Tap, click, or press Space/Up to flap through moving gates cleanly.",
    "space-blitz": "Drag or use Arrow/AD keys to dodge incoming meteors and blast targets with auto-fire plasma.",
    "word-guess": "Enter 5-letter guesses via keyboard or QWERTY pad. Green = exact spot, Amber = wrong spot.",
    "math-sprint": "Pick the correct solution (or press keys 1–4) before the timer fuse burns out!",
    "tactical-grid": "Outsmart the AI on 3×3 or 4×4 grids by completing a full row, column, or diagonal first.",
  };

  function difficultyBand(levelNum) {
    if (levelNum >= 39) return "Expert";
    if (levelNum >= 26) return "Advanced";
    if (levelNum >= 13) return "Intermediate";
    return "Starter";
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}:${String(rem).padStart(2, "0")}`;
  }

  // DOM Elements
  const views = {
    home: document.getElementById("homeView"),
    library: document.getElementById("libraryView"),
    achievements: document.getElementById("achievementsView"),
    progress: document.getElementById("progressView"),
    settings: document.getElementById("settingsView"),
    play: document.getElementById("playView"),
  };

  const navBtns = {
    home: document.getElementById("navHomeBtn"),
    library: document.getElementById("navLibraryBtn"),
    achievements: document.getElementById("navAchievementsBtn"),
    progress: document.getElementById("navProgressBtn"),
  };

  const brandHome = document.getElementById("brandHome");
  const topProfileBtn = document.getElementById("topProfileBtn");
  const topAvatar = document.getElementById("topAvatar");
  const topProfileLv = document.getElementById("topProfileLv");
  const achBadgeCount = document.getElementById("achBadgeCount");
  const soundToggleBtn = document.getElementById("soundToggleBtn");

  // Home
  const homeWelcome = document.getElementById("homeWelcome");
  const homeContinueCard = document.getElementById("homeContinueCard");
  const homeDailyCard = document.getElementById("homeDailyCard");
  const homeRecommendedGrid = document.getElementById("homeRecommendedGrid");
  const homeBrowseAllBtn = document.getElementById("homeBrowseAllBtn");
  const homeRecentList = document.getElementById("homeRecentList");
  const homeAchList = document.getElementById("homeAchList");
  const homeViewBadgesBtn = document.getElementById("homeViewBadgesBtn");

  // Library
  const gamesGrid = document.getElementById("gamesGrid");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const viewModeBtn = document.getElementById("viewModeBtn");

  // Achievements
  const achSummarySub = document.getElementById("achSummarySub");
  const achXpTotalPill = document.getElementById("achXpTotalPill");
  const achievementsGrid = document.getElementById("achievementsGrid");

  // Progress / History
  const historySummaryLabel = document.getElementById("historySummaryLabel");
  const historyFilterSelect = document.getElementById("historyFilterSelect");
  const exportSaveBtn = document.getElementById("exportSaveBtn");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const historyStatsRow = document.getElementById("historyStatsRow");
  const activityChart = document.getElementById("activityChart");
  const categoryBars = document.getElementById("categoryBars");
  const masteryGrid = document.getElementById("masteryGrid");
  const historyShownCount = document.getElementById("historyShownCount");
  const historyList = document.getElementById("historyList");
  const recentEventsList = document.getElementById("recentEventsList");

  // Profile & Settings
  const profileHeroAvatar = document.getElementById("profileHeroAvatar");
  const profileHeroStats = document.getElementById("profileHeroStats");
  const avatarPhotoInput = document.getElementById("avatarPhotoInput");
  const removePhotoBtn = document.getElementById("removePhotoBtn");
  const profileNameInput = document.getElementById("profileNameInput");
  const profileNameError = document.getElementById("profileNameError");
  const saveNameBtn = document.getElementById("saveNameBtn");
  const avatarPicker = document.getElementById("avatarPicker");
  const profileLevelBox = document.getElementById("profileLevelBox");
  const setSoundCb = document.getElementById("setSoundCb");
  const setMusicCb = document.getElementById("setMusicCb");
  const setMasterVolRange = document.getElementById("setMasterVolRange");
  const masterVolLbl = document.getElementById("masterVolLbl");
  const setSfxVolRange = document.getElementById("setSfxVolRange");
  const sfxVolLbl = document.getElementById("sfxVolLbl");
  const setMusicVolRange = document.getElementById("setMusicVolRange");
  const musicVolLbl = document.getElementById("musicVolLbl");
  const setReducedMotionCb = document.getElementById("setReducedMotionCb");
  const setTouchDpadCb = document.getElementById("setTouchDpadCb");
  const setTutorialsCb = document.getElementById("setTutorialsCb");
  const setKeyHintsCb = document.getElementById("setKeyHintsCb");
  const setConfirmExitCb = document.getElementById("setConfirmExitCb");
  const resetTutorialsBtn = document.getElementById("resetTutorialsBtn");
  const settingsExportBtn = document.getElementById("settingsExportBtn");
  const importFileInput = document.getElementById("importFileInput");
  const resetGameSelect = document.getElementById("resetGameSelect");
  const resetSingleGameBtn = document.getElementById("resetSingleGameBtn");
  const resetPrefsBtn = document.getElementById("resetPrefsBtn");
  const resetAllDataBtn = document.getElementById("resetAllDataBtn");

  // Play HUD & Overlays
  const backToLibraryBtn = document.getElementById("backToLibraryBtn");
  const playGameTitle = document.getElementById("playGameTitle");
  const playLevelBadge = document.getElementById("playLevelBadge");
  const playDiffBadge = document.getElementById("playDiffBadge");
  const playModeBadge = document.getElementById("playModeBadge");
  const playObjective = document.getElementById("playObjective");
  const playStats = document.getElementById("playStats");
  const rulesBanner = document.getElementById("rulesBanner");
  const pauseGameBtn = document.getElementById("pauseGameBtn");
  const tryAgainBtn = document.getElementById("tryAgainBtn");
  const moreActionsBtn = document.getElementById("moreActionsBtn");
  const moreActionsMenu = document.getElementById("moreActionsMenu");
  const moreRulesBtn = document.getElementById("moreRulesBtn");
  const moreTutorialBtn = document.getElementById("moreTutorialBtn");
  const moreStagesBtn = document.getElementById("moreStagesBtn");
  const moreSoundBtn = document.getElementById("moreSoundBtn");
  const moreResetBtn = document.getElementById("moreResetBtn");
  const levelStrip = document.getElementById("levelStrip");
  const gameMount = document.getElementById("gameMount");
  const viewportEl = gameMount ? gameMount.parentElement : null;

  const tutorialOverlay = document.getElementById("tutorialOverlay");
  const tutGameLabel = document.getElementById("tutGameLabel");
  const tutStepLabel = document.getElementById("tutStepLabel");
  const tutTitle = document.getElementById("tutTitle");
  const tutBody = document.getElementById("tutBody");
  const tutDots = document.getElementById("tutDots");
  const tutSkipBtn = document.getElementById("tutSkipBtn");
  const tutPrevBtn = document.getElementById("tutPrevBtn");
  const tutNextBtn = document.getElementById("tutNextBtn");

  const rulesModal = document.getElementById("rulesModal");
  const rulesModalTitle = document.getElementById("rulesModalTitle");
  const rulesModalBody = document.getElementById("rulesModalBody");
  const closeRulesModalBtn = document.getElementById("closeRulesModalBtn");
  const rulesReplayTutBtn = document.getElementById("rulesReplayTutBtn");
  const rulesDoneBtn = document.getElementById("rulesDoneBtn");

  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeModalBtn = document.getElementById("resumeModalBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const pauseExitBtn = document.getElementById("pauseExitBtn");

  const levelDrawer = document.getElementById("levelDrawer");
  const levelDrawerTitle = document.getElementById("levelDrawerTitle");
  const levelDrawerGrid = document.getElementById("levelDrawerGrid");
  const closeLevelDrawerBtn = document.getElementById("closeLevelDrawerBtn");

  const resultOverlay = document.getElementById("resultOverlay");
  const resultChapterPill = document.getElementById("resultChapterPill");
  const resultStars = document.getElementById("resultStars");
  const resultHeading = document.getElementById("resultHeading");
  const resultSubtext = document.getElementById("resultSubtext");
  const resultXpBadge = document.getElementById("resultXpBadge");
  const resultActions = document.getElementById("resultActions");
  const resultKeyHint = document.getElementById("resultKeyHint");

  let resultDelayId = null;
  let activeSettingsTab = "audio";

  // Global Confirm & Toasts
  const confirmModal = document.getElementById("confirmModal");
  const confirmTitle = document.getElementById("confirmTitle");
  const confirmMessage = document.getElementById("confirmMessage");
  const confirmCancelBtn = document.getElementById("confirmCancelBtn");
  const confirmOkBtn = document.getElementById("confirmOkBtn");
  const toastStack = document.getElementById("toastStack");

  // Controller state
  let currentView = "home";
  let activeFilter = "all";
  let sortBy = "default";
  let historyGameFilter = "all";
  let searchQuery = "";
  let searchDebounce = null;

  let currentGame = null;
  let currentLevel = 1;
  let currentRunIsPractice = false;
  let currentRunIsDaily = false;
  let activeInstance = null;
  let isGamePaused = false;
  let isRunActive = false;
  let runElapsedSec = 0;
  let runClockId = null;
  let timerNode = null;
  let statValueNodes = {};
  let primaryModalAction = null;
  let confirmCallback = null;
  const resizeSubscribers = new Set();
  let resizeRafId = null;

  function getViewportSize() {
    const rect = viewportEl && viewportEl.getBoundingClientRect
      ? viewportEl.getBoundingClientRect()
      : { width: 340, height: 420 };
    const cs = viewportEl && global.getComputedStyle ? global.getComputedStyle(viewportEl) : null;
    const px = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 20;
    const py = cs ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) : 20;
    const winW = Number(global.innerWidth) || 360;
    const winH = Number(global.innerHeight) || 640;
    const w = Math.max(240, Math.floor((rect.width || Math.min(winW - 24, 520)) - px));
    const h = Math.max(210, Math.floor((rect.height || Math.min(winH - 180, 520)) - py));
    return {
      width: w,
      height: h,
      isLandscape: (winW > winH && winH <= 560) || w > h * 1.25,
      isCompact: winW <= 900 || winH <= 560,
    };
  }

  function scheduleResizeNotify() {
    if (resizeSubscribers.size === 0) return;
    if (typeof global.requestAnimationFrame === "function") {
      if (resizeRafId !== null && typeof global.cancelAnimationFrame === "function") {
        global.cancelAnimationFrame(resizeRafId);
      }
      resizeRafId = global.requestAnimationFrame(() => {
        resizeRafId = null;
        resizeSubscribers.forEach((fn) => {
          try { fn(getViewportSize()); } catch (_) { /* noop */ }
        });
      });
    } else {
      resizeSubscribers.forEach((fn) => {
        try { fn(getViewportSize()); } catch (_) { /* noop */ }
      });
    }
  }

  function closeMoreMenu() {
    if (moreActionsMenu) moreActionsMenu.classList.add("hidden");
    if (moreActionsBtn && typeof moreActionsBtn.setAttribute === "function") {
      moreActionsBtn.setAttribute("aria-expanded", "false");
    }
  }

  const FALLBACK_COVER_DATA_URI =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 180'%3E%3Crect width='320' height='180' fill='%23151922'/%3E%3Crect x='110' y='62' width='100' height='56' rx='18' fill='%23e11d48' opacity='0.9'/%3E%3Cpath d='M138 82v16M130 90h16' stroke='%23fff' stroke-width='4' stroke-linecap='round'/%3E%3Ccircle cx='184' cy='84' r='4' fill='%23fff'/%3E%3Ccircle cx='194' cy='95' r='4' fill='%23fff'/%3E%3C/svg%3E";

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function wireCoverFallback(root) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll("img.tile-cover-img, img.resume-thumb").forEach((img) => {
      if (img.dataset.fbBound) return;
      img.dataset.fbBound = "1";
      img.addEventListener("error", () => {
        if (img.dataset.fbApplied) return;
        img.dataset.fbApplied = "1";
        img.src = FALLBACK_COVER_DATA_URI;
      });
    });
  }

  function showToast(title, detail) {
    if (!toastStack) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `<strong>${escapeHtml(title)}</strong>${detail ? `<div class="view-sub">${escapeHtml(detail)}</div>` : ""}`;
    toastStack.appendChild(t);
    setTimeout(() => {
      if (t.parentNode) t.parentNode.removeChild(t);
    }, 3600);
  }

  function openConfirm({ title, message, confirmLabel = "Confirm", onConfirm }) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOkBtn.textContent = confirmLabel;
    confirmCallback = onConfirm;
    confirmModal.classList.remove("hidden");
  }

  function closeConfirm() {
    confirmModal.classList.add("hidden");
    confirmCallback = null;
  }

  function applySettingsToBody() {
    const s = Storage.getSettings();
    if (global.document && global.document.body) {
      global.document.body.classList.toggle("reduced-motion", Boolean(s.reducedMotion));
      global.document.body.classList.toggle("show-dpad", Boolean(s.showTouchDpad));
    }
    const sfxLabel = s.soundEnabled ? "SFX: ON" : "SFX: OFF";
    if (soundToggleBtn) {
      soundToggleBtn.innerHTML = s.soundEnabled ? Icons.SOUND_ON_SVG : Icons.SOUND_OFF_SVG;
      soundToggleBtn.classList.toggle("muted", !s.soundEnabled);
      soundToggleBtn.setAttribute("aria-label", sfxLabel);
    }
    if (moreSoundBtn) moreSoundBtn.textContent = sfxLabel;
    if (Sound.applyVolumes) Sound.applyVolumes();
    if (Sound.syncMusicState) Sound.syncMusicState();
    scheduleResizeNotify();
  }

  function updateHeaderChrome() {
    const profile = Storage.getProfile();
    const achs = Storage.getAchievements(games);
    const unlockedCount = achs.filter((a) => a.unlocked).length;

    if (topAvatar) topAvatar.innerHTML = Icons.renderAvatarHtml(profile.avatarId, profile.customAvatar, profile.name);
    if (topProfileLv) topProfileLv.textContent = String(profile.levelInfo.level);
    achBadgeCount.textContent = `${unlockedCount}/${achs.length}`;
  }

  function stopRunClock() {
    if (runClockId !== null) {
      clearInterval(runClockId);
      runClockId = null;
    }
  }

  function startRunClock() {
    stopRunClock();
    runClockId = setInterval(() => {
      if (!isRunActive || isGamePaused) return;
      runElapsedSec += 1;
      if (timerNode) timerNode.textContent = formatDuration(runElapsedSec);
    }, 1000);
  }

  function clearResultDelay() {
    if (resultDelayId !== null) {
      clearTimeout(resultDelayId);
      resultDelayId = null;
    }
  }

  function unmountActive() {
    stopRunClock();
    clearResultDelay();
    isRunActive = false;
    isGamePaused = false;
    resizeSubscribers.clear();
    if (resizeRafId !== null && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(resizeRafId);
      resizeRafId = null;
    }
    closeMoreMenu();
    if (pauseGameBtn) pauseGameBtn.textContent = "⏸ Pause";
    if (Sound.setPaused) Sound.setPaused(false);
    if (activeInstance && typeof activeInstance.unmount === "function") {
      activeInstance.unmount();
    }
    activeInstance = null;
    statValueNodes = {};
    timerNode = null;
    primaryModalAction = null;
    gameMount.classList.remove("board-win-fx", "board-fail-fx");
    gameMount.innerHTML = "";
    playStats.innerHTML = "";
    resultOverlay.classList.add("hidden");
    levelDrawer.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    if (rulesModal) rulesModal.classList.add("hidden");
    if (tutorialOverlay) tutorialOverlay.classList.add("hidden");
    if (rulesBanner) rulesBanner.classList.add("hidden");
  }

  function switchView(name) {
    unmountActive();
    currentView = name;
    if (global.document && global.document.body) {
      global.document.body.classList.toggle("is-playing", name === "play");
    }
    Object.keys(views).forEach((k) => views[k].classList.toggle("hidden", k !== name));
    Object.keys(navBtns).forEach((k) => navBtns[k].classList.toggle("active", k === name));
    if (topProfileBtn) topProfileBtn.classList.toggle("active", name === "settings");

    updateHeaderChrome();
    if (name === "home") renderHome();
    else if (name === "library") renderLibrary();
    else if (name === "achievements") renderAchievements();
    else if (name === "progress") renderProgress();
    else if (name === "settings") renderSettings();
  }

  const GENRE_LABELS = {
    "block-drop": "ARCADE",
    "sudoku-vault": "LOGIC",
    "card-match": "MEMORY",
    "merge-numbers": "LOGIC",
    "sliding-puzzle": "LOGIC",
    "pattern-memory": "MEMORY",
    "minesweeper": "LOGIC",
    "code-breaker": "LOGIC",
    "snake-arcade": "ARCADE",
    "whack-goblin": "REFLEX",
    "brick-breaker": "ARCADE",
    "flappy-dodge": "ARCADE",
    "space-blitz": "ARCADE",
    "word-guess": "WORD",
    "math-sprint": "MATH",
    "tactical-grid": "LOGIC",
  };

  function getPersonalBestLabel(prog) {
    const pb = prog.personalBest;
    if (pb && pb.bestSec) return `Best: ${formatDuration(pb.bestSec)}`;
    const starsList = Object.values(prog.bestByLevel || {}).map((x) => Number(x && x.stars) || 0);
    if (starsList.length) return `Best: ${Math.max(...starsList)}★`;
    return "Best: —";
  }

  function buildGameCard(game) {
    const prog = Storage.getGameProgress(game.id);
    const done = prog.completedLevels.length;
    const total = game.levels.length;
    const pct = Math.round((done / total) * 100);
    const highestUnlocked = Math.min(total, done ? Math.max(...prog.completedLevels) + 1 : 1);
    const genreLabel = GENRE_LABELS[game.id] || game.group.toUpperCase();
    const bestLabel = getPersonalBestLabel(prog);
    const isFav = Storage.isFavorite(game.id);

    const card = document.createElement("article");
    card.className = "tile-card";
    card.innerHTML = `
      <div class="tile-cover">
        <img class="tile-cover-img" src="${escapeHtml(game.cover)}" alt="${escapeHtml(game.title)} cover" loading="lazy" />
        <button type="button" class="fav-btn${isFav ? " fav" : ""}" data-act="fav" aria-label="Toggle favorite ${escapeHtml(game.title)}">${isFav ? "★" : "☆"}</button>
        <div class="tile-cover-badges">
          <span class="tile-cat">${escapeHtml(genreLabel)}</span>
          <span class="tile-stages-pill">${total} STAGES</span>
        </div>
      </div>
      <div class="tile-body">
        <div class="tile-title-row">
          <div class="tile-title">${escapeHtml(game.title)}</div>
          <span class="diff-pill">${difficultyBand(highestUnlocked)}</span>
        </div>
        <p class="tile-desc" title="${escapeHtml(game.summary)}">${escapeHtml(game.summary)}</p>
        <div class="tile-meta-block">
          <div class="tile-progress-row">
            <div class="tile-track"><div class="tile-fill" style="width:${pct}%"></div></div>
            <span class="pip-label">${done}/${total} Cleared</span>
          </div>
          <div class="tile-meta-row">
            <span>Unlocked: Lv ${highestUnlocked}</span>
            <span>${escapeHtml(bestLabel)}</span>
          </div>
        </div>
        <div class="tile-footer">
          <button type="button" class="btn btn-primary btn-sm" data-act="play">Play Lv ${prog.nextLevel}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="stages">Stages</button>
        </div>
      </div>
    `;
    wireCoverFallback(card);

    card.querySelector('[data-act="fav"]').addEventListener("click", () => {
      Sound.ui();
      Storage.toggleFavorite(game.id);
      if (currentView === "home") renderHome();
      else renderLibrary();
    });

    card.querySelector('[data-act="play"]').addEventListener("click", () => {
      Sound.ui();
      openGame(game, null, { practice: false, daily: false });
    });

    card.querySelector('[data-act="stages"]').addEventListener("click", () => {
      Sound.ui();
      openLevelDrawer(game);
    });
    return card;
  }

  function renderHome() {
    const gStats = Storage.getGlobalStats(games);
    const profile = gStats.profile;
    const lv = profile.levelInfo;
    const daily = Storage.getDailyChallenge(games);
    const gotd = Storage.getGameOfTheDay(games);

    homeWelcome.innerHTML = `
      <div class="welcome-left">
        <div class="welcome-avatar">${Icons.renderAvatarHtml(profile.avatarId, profile.customAvatar, profile.name)}</div>
        <div>
          <div class="welcome-title">Welcome back, ${escapeHtml(profile.name)}</div>
          <div class="welcome-sub">
            ${gStats.cleared}/${gStats.total} levels (${gStats.pct}%) &middot; ${gStats.totalStars} ★ &middot; ${formatDuration(gStats.stats.totalPlaySeconds)} played
          </div>
        </div>
      </div>
      <div class="welcome-xp">
        <div class="xp-meta">
          <span>Level ${lv.level}</span>
          <span>${lv.currentLevelXp} / ${lv.nextLevelXp} XP (${lv.xp} total)</span>
        </div>
        <div class="tile-track"><div class="tile-fill accent" style="width:${lv.progressPct}%"></div></div>
      </div>
    `;

    // Continue Playing Card
    const resumeGame = (gStats.lastPlayedGameId && games.find((g) => g.id === gStats.lastPlayedGameId)) || games[0];
    const resumeProg = Storage.getGameProgress(resumeGame.id);
    homeContinueCard.innerHTML = `
      <div class="spot-head">
        <span class="spot-eyebrow">${gStats.lastPlayedGameId ? "Continue Playing" : "Recommended Start"}</span>
        <span class="diff-pill">Lv ${resumeProg.nextLevel}/50</span>
      </div>
      <div class="spot-body">
        <img class="resume-thumb" src="${escapeHtml(resumeGame.cover)}" alt="${escapeHtml(resumeGame.title)}" />
        <div>
          <div class="spot-title">${escapeHtml(resumeGame.title)}</div>
          <div class="spot-sub">${resumeProg.completedLevels.length} of 50 levels cleared</div>
        </div>
      </div>
      <div class="spot-foot">
        <span class="view-sub">${difficultyBand(resumeProg.nextLevel)} difficulty</span>
        <button type="button" class="btn btn-primary btn-sm" id="homeResumeBtn">
          ${resumeProg.completedLevels.length > 0 ? `Resume Lv ${resumeProg.nextLevel}` : "Start Lv 1"}
        </button>
      </div>
    `;
    wireCoverFallback(homeContinueCard);
    homeContinueCard.querySelector("#homeResumeBtn").addEventListener("click", () => {
      Sound.ui();
      openGame(resumeGame, resumeProg.nextLevel, { practice: false, daily: false });
    });

    // Daily Challenge Card
    if (daily && daily.game) {
      homeDailyCard.innerHTML = `
        <div class="spot-head">
          <span class="spot-eyebrow">Daily Challenge &middot; ${escapeHtml(daily.date)}</span>
          <span class="diff-pill">Streak: ${daily.streak}d</span>
        </div>
        <div class="spot-body">
          <img class="resume-thumb" src="${escapeHtml(daily.game.cover)}" alt="${escapeHtml(daily.game.title)}" />
          <div>
            <div class="spot-title">${escapeHtml(daily.game.title)} &middot; Stage ${daily.level}</div>
            <div class="spot-sub">${daily.completedToday ? "Completed today! Bonus claimed." : `Reward: +${daily.rewardXp} Bonus XP`}</div>
          </div>
        </div>
        <div class="spot-foot">
          <span class="view-sub">Best Streak: ${daily.bestStreak}d</span>
          <button type="button" class="btn ${daily.completedToday ? "btn-ghost" : "btn-accent"} btn-sm" id="homeDailyBtn">
            ${daily.completedToday ? "Replay Daily ✓" : "Play Daily"}
          </button>
        </div>
      `;
      wireCoverFallback(homeDailyCard);
      homeDailyCard.querySelector("#homeDailyBtn").addEventListener("click", () => {
        Sound.ui();
        openGame(daily.game, daily.level, { practice: false, daily: true });
      });
    }

    // Game of the Day + 3 Recommended
    homeRecommendedGrid.innerHTML = "";
    const picks = [];
    if (gotd) picks.push(gotd);
    games
      .filter((g) => !gotd || g.id !== gotd.id)
      .sort((a, b) => Storage.getGameProgress(a.id).completedLevels.length - Storage.getGameProgress(b.id).completedLevels.length)
      .slice(0, 3)
      .forEach((g) => picks.push(g));
    picks.forEach((g) => homeRecommendedGrid.appendChild(buildGameCard(g, { compact: true })));

    // Recently Played
    const recentGames = games
      .map((g) => ({ game: g, prog: Storage.getGameProgress(g.id) }))
      .filter((x) => x.prog.lastPlayedAt)
      .sort((a, b) => b.prog.lastPlayedAt - a.prog.lastPlayedAt)
      .slice(0, 4);

    homeRecentList.innerHTML = "";
    if (!recentGames.length) {
      homeRecentList.innerHTML = `<div class="view-sub">No games played yet — launch any title above!</div>`;
    } else {
      recentGames.forEach(({ game, prog }) => {
        const row = document.createElement("div");
        row.className = "mini-row";
        row.innerHTML = `<span><strong>${game.title}</strong> &middot; ${prog.completedLevels.length}/50</span>`;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-ghost btn-sm";
        b.textContent = `Lv ${prog.nextLevel}`;
        b.addEventListener("click", () => { Sound.ui(); openGame(game, prog.nextLevel); });
        row.appendChild(b);
        homeRecentList.appendChild(row);
      });
    }

    // Pinned / Recent Badges
    const achs = Storage.getAchievements(games);
    const pinnedIds = profile.pinnedAchievements || [];
    const shownAchs = [
      ...achs.filter((a) => pinnedIds.includes(a.id)),
      ...achs.filter((a) => !pinnedIds.includes(a.id) && a.unlocked),
      ...achs.filter((a) => !a.unlocked),
    ].slice(0, 4);

    homeAchList.innerHTML = "";
    shownAchs.forEach((a) => {
      const row = document.createElement("div");
      row.className = "mini-row";
      row.innerHTML = `
        <span>${a.unlocked ? "★" : "🔒"} <strong>${a.name}</strong></span>
        <span class="view-sub">${a.unlocked ? "Unlocked" : `+${a.xp} XP`}</span>
      `;
      homeAchList.appendChild(row);
    });
  }

  function renderLibrary() {
    const s = Storage.getSettings();
    const isList = s.libraryView === "list";
    gamesGrid.classList.toggle("list-view", isList);
    viewModeBtn.textContent = isList ? "Grid View" : "List View";
    gamesGrid.innerHTML = "";

    let filtered = games.slice();
    if (activeFilter === "favorites") {
      filtered = filtered.filter((g) => Storage.isFavorite(g.id));
    } else if (activeFilter !== "all") {
      filtered = filtered.filter((g) => g.group === activeFilter);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.summary.toLowerCase().includes(q)
      );
    }

    if (sortBy === "recent") {
      filtered.sort((a, b) => (Storage.getGameProgress(b.id).lastPlayedAt || 0) - (Storage.getGameProgress(a.id).lastPlayedAt || 0));
    } else if (sortBy === "progress") {
      filtered.sort((a, b) => Storage.getGameProgress(b.id).completedLevels.length - Storage.getGameProgress(a.id).completedLevels.length);
    } else if (sortBy === "difficulty") {
      filtered.sort((a, b) => Storage.getGameProgress(b.id).nextLevel - Storage.getGameProgress(a.id).nextLevel);
    } else {
      filtered.sort((a, b) => Number(Storage.isFavorite(b.id)) - Number(Storage.isFavorite(a.id)));
    }

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-box";
      empty.innerHTML = `<strong>No games match your filters</strong><p class="view-sub">Try clearing the search query or switching category tabs.</p>`;
      const clr = document.createElement("button");
      clr.type = "button";
      clr.className = "btn btn-primary btn-sm";
      clr.textContent = "Clear Filters";
      clr.addEventListener("click", () => {
        searchQuery = "";
        searchInput.value = "";
        activeFilter = "all";
        document.querySelectorAll(".tab-pill[data-filter]").forEach((c) => c.classList.toggle("active", c.dataset.filter === "all"));
        renderLibrary();
      });
      empty.appendChild(clr);
      gamesGrid.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((game) => frag.appendChild(buildGameCard(game)));
    gamesGrid.appendChild(frag);
  }

  function renderAchievements() {
    Storage.syncAchievements(games);
    const achs = Storage.getAchievements(games);
    const profile = Storage.getProfile();
    const pinned = profile.pinnedAchievements || [];
    const unlockedCount = achs.filter((a) => a.unlocked).length;

    achXpTotalPill.textContent = `${unlockedCount} / ${achs.length} Unlocked`;
    achSummarySub.textContent = `Earned ${achs.filter((a) => a.unlocked).reduce((s, a) => s + a.xp, 0)} XP from badges. Pin up to 3 on Home.`;
    achievementsGrid.innerHTML = "";

    const frag = document.createDocumentFragment();
    achs.forEach((a) => {
      const isPinned = pinned.includes(a.id);
      const card = document.createElement("div");
      card.className = `ach-card${a.unlocked ? " unlocked" : ""}`;
      card.innerHTML = `
        <div class="ach-medallion" style="--pct:${a.progressPct}%">
          <div class="ach-icon">${Icons.getBadgeSvg(a.icon)}</div>
        </div>
        <div class="ach-info">
          <div class="ach-top">
            <span class="ach-name">${escapeHtml(a.name)}</span>
          </div>
          <span class="ach-xp">+${a.xp} XP &middot; ${a.progressCurrent}/${a.progressTarget}</span>
          <p class="view-sub">${escapeHtml(a.desc)}</p>
          <div class="ach-foot">
            <span class="view-sub">${a.unlocked ? `Unlocked ${escapeHtml(a.unlockedAt || "")}` : `${a.progressPct}%`}</span>
            ${a.unlocked ? `<button type="button" class="btn btn-ghost btn-sm">${isPinned ? "Pinned ★" : "Pin"}</button>` : ""}
          </div>
        </div>
      `;
      const pinBtn = card.querySelector("button");
      if (pinBtn) {
        pinBtn.addEventListener("click", () => {
          Sound.ui();
          Storage.togglePinnedAchievement(a.id);
          renderAchievements();
        });
      }
      frag.appendChild(card);
    });
    achievementsGrid.appendChild(frag);
  }

  function populateHistoryFilter() {
    if (!historyFilterSelect || historyFilterSelect.children.length > 1) return;
    games.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.title;
      historyFilterSelect.appendChild(opt);
    });
  }

  function renderProgress() {
    populateHistoryFilter();
    const gStats = Storage.getGlobalStats(games);
    const allHistory = Storage.getHistory();
    const filteredHistory =
      historyGameFilter === "all" ? allHistory : allHistory.filter((h) => h.gameId === historyGameFilter);

    const avgStars = allHistory.length > 0
      ? (allHistory.reduce((acc, h) => acc + (h.stars || 1), 0) / allHistory.length).toFixed(1)
      : "—";
    const totalAttempts = gStats.stats.wins + gStats.stats.losses;
    const winRate = totalAttempts > 0 ? `${Math.round((gStats.stats.wins / totalAttempts) * 100)}%` : "—";
    const avgAttempts = gStats.cleared > 0 ? (totalAttempts / gStats.cleared).toFixed(1) : "—";
    const favGame = games.find((g) => g.id === gStats.topGameId);

    historyStatsRow.innerHTML = `
      <div class="history-kpi"><span class="history-kpi-label">Cleared</span><span class="history-kpi-val">${gStats.cleared}/${gStats.total}</span></div>
      <div class="history-kpi"><span class="history-kpi-label">Sessions</span><span class="history-kpi-val">${gStats.stats.totalSessions}</span></div>
      <div class="history-kpi"><span class="history-kpi-label">Win Rate</span><span class="history-kpi-val">${winRate}</span></div>
      <div class="history-kpi"><span class="history-kpi-label">Avg Rating</span><span class="history-kpi-val">${avgStars} ★</span></div>
      <div class="history-kpi"><span class="history-kpi-label">Playtime</span><span class="history-kpi-val">${formatDuration(gStats.stats.totalPlaySeconds)}</span></div>
      <div class="history-kpi"><span class="history-kpi-label">Top Game</span><span class="history-kpi-val">${favGame ? escapeHtml(favGame.title) : "—"} (${avgAttempts}x)</span></div>
    `;

    // 7-day CSS bar chart
    activityChart.innerHTML = "";
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = Storage.getLocalDateStr(d);
      const cnt = Number(gStats.stats.dailyActivity[key]) || 0;
      days.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), cnt });
    }
    const maxDay = Math.max(1, ...days.map((x) => x.cnt));
    days.forEach((d) => {
      const col = document.createElement("div");
      col.className = "bar-col";
      const hPct = Math.round((d.cnt / maxDay) * 76);
      col.innerHTML = `<div class="bar-rect" style="height:${Math.max(4, hPct)}px" title="${d.cnt} plays"></div><span class="bar-lbl">${d.label}</span>`;
      activityChart.appendChild(col);
    });

    // Category Mastery Bars
    categoryBars.innerHTML = "";
    [
      { key: "memory", label: "Memory & Word" },
      { key: "logic", label: "Logic & Math" },
      { key: "arcade", label: "Fun & Arcade" },
    ].forEach((cat) => {
      const catTotal = games.filter((g) => g.group === cat.key).length * Storage.TOTAL_LEVELS_PER_GAME;
      const catCleared = gStats.byGroup[cat.key] || 0;
      const pct = catTotal > 0 ? Math.round((catCleared / catTotal) * 100) : 0;
      const wrap = document.createElement("div");
      wrap.innerHTML = `
        <div class="mastery-top"><span>${cat.label}</span><span class="pip-label">${catCleared}/${catTotal} (${pct}%)</span></div>
        <div class="tile-track"><div class="tile-fill" style="width:${pct}%"></div></div>
      `;
      categoryBars.appendChild(wrap);
    });

    masteryGrid.innerHTML = "";
    const playedGames = games.filter((game) => {
      const p = Storage.getGameProgress(game.id);
      return p.attempts > 0 || p.completedLevels.length > 0;
    });
    if (!playedGames.length) {
      const empty = document.createElement("div");
      empty.className = "empty-box";
      empty.innerHTML = `<strong>No games played yet</strong><p class="view-sub">Launch any game from the library to start tracking per-stage stats here.</p>`;
      const browseBtn = document.createElement("button");
      browseBtn.type = "button";
      browseBtn.className = "btn btn-primary btn-sm";
      browseBtn.textContent = "Browse Games";
      browseBtn.addEventListener("click", () => { Sound.ui(); switchView("library"); });
      empty.appendChild(browseBtn);
      masteryGrid.appendChild(empty);
    } else {
      playedGames.forEach((game) => {
        const prog = Storage.getGameProgress(game.id);
        const pct = Math.round((prog.completedLevels.length / game.levels.length) * 100);
        const wr = prog.attempts > 0 ? `${Math.round((prog.wins / prog.attempts) * 100)}% WR` : "0% WR";
        const bestTime = prog.personalBest && prog.personalBest.bestSec ? ` · Best ${prog.personalBest.bestSec}s` : "";
        const chip = document.createElement("div");
        chip.className = "prog-game-card";
        chip.innerHTML = `
          <div class="mastery-top">
            <span>${escapeHtml(game.title)}</span>
            <span class="pip-label">${prog.completedLevels.length}/${game.levels.length} (Lv ${prog.nextLevel})</span>
          </div>
          <div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div>
          <div class="view-sub" style="font-size:0.72rem;">${prog.attempts} sessions &middot; ${wr}${bestTime}</div>
        `;
        masteryGrid.appendChild(chip);
      });
    }

    historySummaryLabel.textContent = `${allHistory.length} saved milestone${allHistory.length === 1 ? "" : "s"}`;
    const visible = filteredHistory.slice(0, 50);
    historyShownCount.textContent = filteredHistory.length > 50 ? `Latest 50 of ${filteredHistory.length}` : `${visible.length} shown`;
    historyList.innerHTML = "";

    if (!visible.length) {
      historyList.innerHTML = `<div class="history-empty">No completed levels recorded for this filter yet.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    visible.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "history-item";
      const starsStr = "★".repeat(entry.stars || 1) + "☆".repeat(Math.max(0, 3 - (entry.stars || 1)));
      row.innerHTML = `
        <div class="history-left">
          <span class="history-lv">LV ${entry.level}</span>
          <div>
            <strong>${escapeHtml(entry.gameTitle)}</strong>
            <span class="view-sub"> &mdash; ${escapeHtml(entry.summary)}</span>
          </div>
        </div>
        <div>
          <span class="history-stars">${starsStr}</span>
          <span class="view-sub" style="margin-left: 10px">${escapeHtml(entry.completedAt)}</span>
        </div>
      `;
      frag.appendChild(row);
    });
    historyList.appendChild(frag);

    if (recentEventsList) {
      const events = Storage.getRecentEvents();
      recentEventsList.innerHTML = "";
      if (!events.length) {
        recentEventsList.innerHTML = `<div class="history-empty">No recent events recorded yet.</div>`;
      } else {
        const eFrag = document.createDocumentFragment();
        events.slice(0, 30).forEach((ev) => {
          const row = document.createElement("div");
          row.className = "history-item";
          row.innerHTML = `
            <div class="history-left">
              <span class="history-lv">${escapeHtml(String(ev.type || "win").toUpperCase())}</span>
              <div>
                <strong>${escapeHtml(ev.text)}</strong>
                ${ev.meta ? `<span class="view-sub"> &mdash; ${escapeHtml(ev.meta)}</span>` : ""}
              </div>
            </div>
            <span class="view-sub">${escapeHtml(ev.date || "")}</span>
          `;
          eFrag.appendChild(row);
        });
        recentEventsList.appendChild(eFrag);
      }
    }
  }

  function syncSettingsTabs() {
    document.querySelectorAll("#settingsTabs .tab-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.stab === activeSettingsTab);
    });
    document.querySelectorAll(".settings-tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.spanel !== activeSettingsTab);
    });
  }

  function renderSettings() {
    const gStats = Storage.getGlobalStats(games);
    const profile = gStats.profile;
    const s = Storage.getSettings();
    const lv = profile.levelInfo;

    profileNameInput.value = profile.name;
    if (profileHeroAvatar) {
      profileHeroAvatar.innerHTML = Icons.renderAvatarHtml(profile.avatarId, profile.customAvatar, profile.name);
    }
    if (removePhotoBtn) {
      removePhotoBtn.classList.toggle("hidden", !profile.customAvatar);
    }
    if (profileHeroStats) {
      profileHeroStats.innerHTML = `
        <div class="history-kpi"><span class="history-kpi-label">Cleared Stages</span><span class="history-kpi-val">${gStats.cleared}/${gStats.total}</span></div>
        <div class="history-kpi"><span class="history-kpi-label">Total Stars</span><span class="history-kpi-val">${gStats.totalStars} ★</span></div>
        <div class="history-kpi"><span class="history-kpi-label">Daily Streak</span><span class="history-kpi-val">${gStats.daily.streak}d (Best ${gStats.daily.bestStreak}d)</span></div>
      `;
    }

    avatarPicker.innerHTML = "";
    Icons.AVATARS.forEach((av) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `avatar-opt${!profile.customAvatar && av.id === profile.avatarId ? " selected" : ""}`;
      btn.title = av.label;
      btn.innerHTML = av.svg;
      btn.addEventListener("click", () => {
        Sound.ui();
        Storage.updateProfile({ avatarId: av.id, customAvatar: null });
        updateHeaderChrome();
        renderSettings();
      });
      avatarPicker.appendChild(btn);
    });

    profileLevelBox.innerHTML = `
      <div class="xp-meta"><span>Player Level ${lv.level}</span><span>${lv.currentLevelXp} / ${lv.nextLevelXp} XP (${lv.xp} total)</span></div>
      <div class="prog-track"><div class="tile-fill accent" style="width:${lv.progressPct}%"></div></div>
    `;

    setSoundCb.checked = s.soundEnabled;
    setMusicCb.checked = s.musicEnabled;
    if (setMasterVolRange) setMasterVolRange.value = s.masterVolume;
    if (masterVolLbl) masterVolLbl.textContent = `${s.masterVolume}%`;
    if (setSfxVolRange) setSfxVolRange.value = s.sfxVolume;
    if (sfxVolLbl) sfxVolLbl.textContent = `${s.sfxVolume}%`;
    if (setMusicVolRange) setMusicVolRange.value = s.musicVolume;
    if (musicVolLbl) musicVolLbl.textContent = `${s.musicVolume}%`;
    if (setTouchDpadCb) setTouchDpadCb.checked = Boolean(s.showTouchDpad);
    if (setTutorialsCb) setTutorialsCb.checked = s.showTutorials !== false;
    setReducedMotionCb.checked = s.reducedMotion;
    setKeyHintsCb.checked = s.showKeyHints;
    setConfirmExitCb.checked = s.confirmExit;
    if (profileNameError) profileNameError.classList.add("hidden");
    syncSettingsTabs();

    if (resetGameSelect.children.length === 0) {
      games.forEach((g) => {
        const opt = document.createElement("option");
        opt.value = g.id;
        opt.textContent = g.title;
        resetGameSelect.appendChild(opt);
      });
    }
  }

  function renderLevelStrip() {
    if (!currentGame) return;
    const prog = Storage.getGameProgress(currentGame.id);
    const total = currentGame.levels.length;
    const highestAllowed = Math.min(total, prog.completedLevels.length ? Math.max(...prog.completedLevels) + 1 : 1);
    levelStrip.innerHTML = "";

    const start = Math.max(1, Math.min(total - 5, currentLevel - 2));
    const end = Math.min(total, start + 5);

    for (let lv = start; lv <= end; lv++) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isDone = prog.completedLevels.includes(lv);
      const isCurrent = lv === currentLevel;
      const isUnlocked = currentRunIsPractice ? isDone || lv === currentLevel : lv <= highestAllowed || isDone || isCurrent;
      btn.className = `lvl-pill${isDone ? " completed" : ""}${isCurrent ? " current" : ""}`;
      btn.textContent = isDone ? `✓ ${lv}` : `${lv}`;
      btn.disabled = !isUnlocked;
      btn.addEventListener("click", () => { Sound.ui(); launchLevel(lv); });
      levelStrip.appendChild(btn);
    }

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "lvl-pill";
    allBtn.textContent = `All 1–${total} ▾`;
    allBtn.addEventListener("click", () => { Sound.ui(); openLevelDrawer(); });
    levelStrip.appendChild(allBtn);
  }

  function openLevelDrawer(targetGame) {
    const g = targetGame || currentGame;
    if (!g) return;
    const prog = Storage.getGameProgress(g.id);
    const total = g.levels.length;
    const highestAllowed = Math.min(total, prog.completedLevels.length ? Math.max(...prog.completedLevels) + 1 : 1);
    const activeLv = currentView === "play" && currentGame && currentGame.id === g.id ? currentLevel : prog.nextLevel;

    levelDrawerTitle.textContent = `${g.title} — Stages (1–${total})`;
    levelDrawerGrid.innerHTML = "";

    for (let lv = 1; lv <= total; lv++) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isDone = prog.completedLevels.includes(lv);
      const isCurrent = lv === activeLv;
      const isUnlocked = lv <= highestAllowed || isDone || isCurrent;
      btn.className = `lvl-pill${isDone ? " completed" : ""}${isCurrent ? " current" : ""}`;
      btn.textContent = isDone ? `✓ ${lv}` : isUnlocked ? `${lv}` : `🔒 ${lv}`;
      btn.disabled = !isUnlocked;
      btn.addEventListener("click", () => {
        Sound.ui();
        levelDrawer.classList.add("hidden");
        if (currentView === "play" && currentGame && currentGame.id === g.id) launchLevel(lv);
        else openGame(g, lv, { practice: isDone, daily: false });
      });
      levelDrawerGrid.appendChild(btn);
    }
    levelDrawer.classList.remove("hidden");
  }

  function openRulesModal() {
    if (!currentGame || !rulesModal || !rulesModalBody) return;
    const g = Guides && Guides.getGuide(currentGame.id);
    if (rulesModalTitle) rulesModalTitle.textContent = `${currentGame.title} — How to Play`;
    if (g) {
      rulesModalBody.innerHTML = `
        <div class="rules-block"><h4>Objective</h4><p>${escapeHtml(g.objective)}</p></div>
        <div class="rules-block"><h4>How to Play</h4><ul>${g.howTo.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul></div>
        <div class="rules-block"><h4>Controls</h4><p>${escapeHtml(g.controls)}</p></div>
        <div class="rules-block"><h4>Scoring &amp; Failure</h4><p><strong>Win:</strong> ${escapeHtml(g.scoring)}<br/><strong>Fail:</strong> ${escapeHtml(g.failCondition)}</p></div>
      `;
    } else {
      rulesModalBody.innerHTML = `<div class="rules-block"><p>${escapeHtml(GAME_INSTRUCTIONS[currentGame.id] || currentGame.summary)}</p></div>`;
    }
    if (isRunActive && !isGamePaused) {
      if (activeInstance && typeof activeInstance.pause === "function") activeInstance.pause();
      isGamePaused = true;
      if (Sound.setPaused) Sound.setPaused(true);
    }
    rulesModal.classList.remove("hidden");
  }

  function closeRulesModal() {
    if (!rulesModal || rulesModal.classList.contains("hidden")) return;
    rulesModal.classList.add("hidden");
    if (isRunActive && isGamePaused && pauseOverlay.classList.contains("hidden") && (!tutorialOverlay || tutorialOverlay.classList.contains("hidden"))) {
      isGamePaused = false;
      if (Sound.setPaused) Sound.setPaused(false);
      if (activeInstance && typeof activeInstance.resume === "function") activeInstance.resume();
    }
  }

  let tutIndex = 0;
  function renderTutorialStep() {
    if (!currentGame || !tutorialOverlay) return;
    const g = Guides && Guides.getGuide(currentGame.id);
    const steps = (g && g.tutorial) || [];
    if (!steps.length) { tutorialOverlay.classList.add("hidden"); return; }
    tutIndex = Math.max(0, Math.min(steps.length - 1, tutIndex));
    const step = steps[tutIndex];
    if (tutGameLabel) tutGameLabel.textContent = currentGame.title;
    if (tutStepLabel) tutStepLabel.textContent = `Step ${tutIndex + 1}/${steps.length}`;
    if (tutTitle) tutTitle.textContent = step.title;
    if (tutBody) tutBody.textContent = step.text;
    if (tutDots) {
      tutDots.innerHTML = steps.map((_, idx) => `<span class="tut-dot${idx === tutIndex ? " active" : ""}"></span>`).join("");
    }
    if (tutPrevBtn) tutPrevBtn.disabled = tutIndex === 0;
    if (tutNextBtn) tutNextBtn.textContent = tutIndex === steps.length - 1 ? "Let's Play!" : "Next";
  }

  function openTutorial() {
    if (!currentGame || !tutorialOverlay) return;
    const g = Guides && Guides.getGuide(currentGame.id);
    if (!g || !g.tutorial || !g.tutorial.length) return;
    tutIndex = 0;
    if (isRunActive && !isGamePaused) {
      if (activeInstance && typeof activeInstance.pause === "function") activeInstance.pause();
      isGamePaused = true;
      if (Sound.setPaused) Sound.setPaused(true);
    }
    renderTutorialStep();
    tutorialOverlay.classList.remove("hidden");
  }

  function closeTutorial(markDone = true) {
    if (!tutorialOverlay || tutorialOverlay.classList.contains("hidden")) return;
    tutorialOverlay.classList.add("hidden");
    if (markDone && currentGame) Storage.markTutorialSeen(currentGame.id);
    if (isRunActive && isGamePaused && pauseOverlay.classList.contains("hidden")) {
      isGamePaused = false;
      if (Sound.setPaused) Sound.setPaused(false);
      if (activeInstance && typeof activeInstance.resume === "function") activeInstance.resume();
    }
  }

  function togglePauseModal(forceState) {
    if (!isRunActive || !resultOverlay.classList.contains("hidden")) return;
    isGamePaused = forceState !== undefined ? forceState : !isGamePaused;
    if (pauseGameBtn) pauseGameBtn.textContent = isGamePaused ? "▶ Resume" : "⏸ Pause";
    if (Sound.setPaused) Sound.setPaused(isGamePaused);
    if (isGamePaused) {
      if (activeInstance && typeof activeInstance.pause === "function") activeInstance.pause();
      pauseOverlay.classList.remove("hidden");
    } else {
      pauseOverlay.classList.add("hidden");
      if (activeInstance && typeof activeInstance.resume === "function") activeInstance.resume();
    }
  }

  function showResultModal({ won, stars, summary, outcome }) {
    isRunActive = false;
    stopRunClock();
    if (pauseGameBtn) pauseGameBtn.textContent = "⏸ Pause";
    pauseOverlay.classList.add("hidden");
    resultOverlay.classList.remove("hidden");
    resultActions.innerHTML = "";
    primaryModalAction = null;

    const s = Storage.getSettings();
    resultKeyHint.classList.toggle("hidden", !s.showKeyHints);

    if (outcome && outcome.xpEarned > 0) {
      resultXpBadge.textContent = `+${outcome.xpEarned} XP`;
      resultXpBadge.classList.remove("hidden");
    } else if (won) {
      resultXpBadge.textContent = currentRunIsPractice ? "Practice Mode (0 XP)" : "Replay Clear (+0 XP)";
      resultXpBadge.classList.remove("hidden");
    } else {
      resultXpBadge.classList.add("hidden");
    }

    let primaryBtn = null;

    if (won) {
      const chInfo = Guides && typeof Guides.getChapterInfo === "function"
        ? Guides.getChapterInfo(currentLevel)
        : { isMilestone: currentLevel % 5 === 0, title: `Chapter ${Math.ceil(currentLevel / 5)}` };
      const isChapter = chInfo.isMilestone;
      const prog = Storage.getGameProgress(currentGame.id);
      let chStars = 0;
      let chCleared = 0;
      if (isChapter) {
        for (let lv = chInfo.startLv; lv <= chInfo.endLv; lv++) {
          if (prog.completedLevels.includes(lv)) chCleared += 1;
          chStars += Number((prog.bestByLevel[lv] && prog.bestByLevel[lv].stars) || (lv === currentLevel ? stars : 0));
        }
      }

      if (resultChapterPill) {
        if (isChapter) {
          resultChapterPill.textContent = `★ Chapter ${chInfo.chapter} Milestone ★`;
          resultChapterPill.classList.remove("hidden");
        } else {
          resultChapterPill.classList.add("hidden");
        }
      }

      resultStars.textContent = "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));
      resultHeading.textContent = isChapter ? chInfo.title : `Stage ${currentLevel} Complete`;
      resultSubtext.textContent = isChapter
        ? `Chapter ${chCleared}/5 cleared (${chStars}/15 ★) · ${summary}`
        : `${summary} · Time ${formatDuration(runElapsedSec)}`;

      const hasNext = currentLevel < currentGame.levels.length;
      if (hasNext) {
        const nextAction = () => launchLevel(currentLevel + 1);
        primaryBtn = document.createElement("button");
        primaryBtn.type = "button";
        primaryBtn.className = isChapter ? "btn btn-accent" : "btn btn-primary";
        primaryBtn.textContent = isChapter
          ? `Continue to Stage ${currentLevel + 1}`
          : `Next Stage ${currentLevel + 1}`;
        primaryBtn.addEventListener("click", nextAction);
        resultActions.appendChild(primaryBtn);
        primaryModalAction = nextAction;
      }

      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "btn btn-ghost";
      retryBtn.textContent = "Replay";
      retryBtn.addEventListener("click", retryCurrentLevel);
      resultActions.appendChild(retryBtn);

      if (!hasNext) {
        const resetAction = () => resetCurrentGameToLv1();
        primaryBtn = document.createElement("button");
        primaryBtn.type = "button";
        primaryBtn.className = "btn btn-primary";
        primaryBtn.textContent = "Restart Stage 1";
        primaryBtn.addEventListener("click", resetAction);
        resultActions.appendChild(primaryBtn);
        primaryModalAction = resetAction;
      }
    } else {
      if (resultChapterPill) resultChapterPill.classList.add("hidden");
      resultStars.textContent = "✕";
      resultHeading.textContent = `Stage ${currentLevel} Failed`;
      resultSubtext.textContent = `${summary} · Time ${formatDuration(runElapsedSec)}`;

      primaryBtn = document.createElement("button");
      primaryBtn.type = "button";
      primaryBtn.className = "btn btn-primary";
      primaryBtn.textContent = "Try Again";
      primaryBtn.addEventListener("click", retryCurrentLevel);
      resultActions.appendChild(primaryBtn);
      primaryModalAction = retryCurrentLevel;
    }

    const libBtn = document.createElement("button");
    libBtn.type = "button";
    libBtn.className = "btn btn-ghost";
    libBtn.textContent = "Exit";
    libBtn.addEventListener("click", () => switchView("library"));
    resultActions.appendChild(libBtn);

    if (primaryBtn && typeof primaryBtn.focus === "function") {
      setTimeout(() => primaryBtn.focus(), 20);
    }
  }

  function launchLevel(levelNumber) {
    if (!currentGame) return;
    unmountActive();
    currentLevel = levelNumber;
    runElapsedSec = 0;
    isRunActive = true;
    isGamePaused = false;
    Storage.setLastPlayed(currentGame.id);

    const lvlCfg = currentGame.levels[levelNumber - 1] || currentGame.levels[0];
    playGameTitle.textContent = currentGame.title;
    playLevelBadge.textContent = `LV ${levelNumber}/${currentGame.levels.length} ▾`;
    playDiffBadge.textContent = difficultyBand(levelNumber);
    playObjective.textContent = lvlCfg.objective;
    rulesBanner.textContent = GAME_INSTRUCTIONS[currentGame.id] || currentGame.summary;

    if (currentRunIsDaily) {
      playModeBadge.textContent = "DAILY";
      playModeBadge.classList.remove("hidden");
    } else if (currentRunIsPractice) {
      playModeBadge.textContent = "PRACTICE";
      playModeBadge.classList.remove("hidden");
    } else {
      playModeBadge.classList.add("hidden");
    }

    renderLevelStrip();

    const ctx = {
      initStats: (items) => {
        playStats.innerHTML = "";
        statValueNodes = {};

        // Fixed live timer pill always first
        const tPill = document.createElement("div");
        tPill.className = "stat-pill";
        tPill.innerHTML = `<span class="stat-k">Time</span><span class="stat-v">0:00</span>`;
        timerNode = tPill.querySelector(".stat-v");
        playStats.appendChild(tPill);

        items.forEach((item) => {
          const pill = document.createElement("div");
          pill.className = "stat-pill";
          pill.innerHTML = `<span class="stat-k">${item.label}</span><span class="stat-v"></span>`;
          const valEl = pill.querySelector(".stat-v");
          valEl.textContent = item.value;
          statValueNodes[item.key] = valEl;
          playStats.appendChild(pill);
        });
      },
      updateStat: (key, value) => {
        if (statValueNodes[key]) statValueNodes[key].textContent = value;
      },
      getViewportSize,
      onResize: (fn) => {
        if (typeof fn === "function") resizeSubscribers.add(fn);
        return () => resizeSubscribers.delete(fn);
      },
      requestPause: () => togglePauseModal(true),
      onWin: ({ stars = 3, summary = "" }) => {
        if (!isRunActive) return;
        isRunActive = false;
        stopRunClock();
        Sound.win();
        const outcome = Storage.recordPlayResult({
          gameId: currentGame.id,
          gameTitle: currentGame.title,
          level: currentLevel,
          won: true,
          stars,
          summary,
          elapsedSec: runElapsedSec,
          isPractice: currentRunIsPractice,
          isDailyChallenge: currentRunIsDaily,
          gamesList: games,
        });
        updateHeaderChrome();
        renderLevelStrip();
        if (outcome.dailyCompletedNow) showToast("Daily Challenge Complete!", "+120 Bonus XP earned");
        if (outcome.leveledUp) {
          Sound.levelUp();
          showToast(`Level Up! Player Lv ${outcome.playerLevel}`, "Keep pushing your streak!");
        }
        outcome.newlyUnlockedAchievements.forEach((a) => {
          showToast(`Badge Unlocked: ${a.name}`, `+${a.xp} XP · ${a.desc}`);
        });
        gameMount.classList.add("board-win-fx");
        clearResultDelay();
        resultDelayId = setTimeout(() => {
          resultDelayId = null;
          showResultModal({ won: true, stars, summary, outcome });
        }, 750);
      },
      onFail: ({ summary = "Try again!" }) => {
        if (!isRunActive) return;
        isRunActive = false;
        stopRunClock();
        Sound.fail();
        const outcome = Storage.recordPlayResult({
          gameId: currentGame.id,
          gameTitle: currentGame.title,
          level: currentLevel,
          won: false,
          stars: 0,
          summary,
          elapsedSec: runElapsedSec,
          isPractice: currentRunIsPractice,
          isDailyChallenge: currentRunIsDaily,
          gamesList: games,
        });
        gameMount.classList.add("board-fail-fx");
        clearResultDelay();
        resultDelayId = setTimeout(() => {
          resultDelayId = null;
          showResultModal({ won: false, stars: 0, summary, outcome });
        }, 750);
      },
    };

    activeInstance = currentGame.mount(gameMount, ctx, levelNumber);
    startRunClock();
    scheduleResizeNotify();

    const s = Storage.getSettings();
    if (s.showTutorials && !Storage.hasSeenTutorial(currentGame.id)) {
      openTutorial();
    }
  }

  function openGame(game, explicitLevel, opts = {}) {
    currentGame = game;
    currentRunIsPractice = Boolean(opts.practice);
    currentRunIsDaily = Boolean(opts.daily);
    const prog = Storage.getGameProgress(game.id);
    switchView("play");
    launchLevel(explicitLevel || prog.nextLevel);
  }

  function retryCurrentLevel() {
    clearResultDelay();
    gameMount.classList.remove("board-win-fx", "board-fail-fx");
    resultOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    primaryModalAction = null;
    isRunActive = true;
    isGamePaused = false;
    if (pauseGameBtn) pauseGameBtn.textContent = "⏸ Pause";
    if (Sound.setPaused) Sound.setPaused(false);
    runElapsedSec = 0;
    if (timerNode) timerNode.textContent = "0:00";
    if (activeInstance && typeof activeInstance.restart === "function") {
      activeInstance.restart();
      startRunClock();
    } else if (currentGame) {
      launchLevel(currentLevel);
    }
  }

  function resetCurrentGameToLv1() {
    if (!currentGame) return;
    currentRunIsPractice = false;
    currentRunIsDaily = false;
    Storage.resetGameToLevelOne(currentGame.id);
    updateHeaderChrome();
    launchLevel(1);
  }

  function requestExitPlay() {
    const s = Storage.getSettings();
    if (s.confirmExit && isRunActive && runElapsedSec >= 3) {
      togglePauseModal(true);
      openConfirm({
        title: "Leave Current Level?",
        message: "Exit back to the Games library? Your completed levels remain saved.",
        confirmLabel: "Exit to Games",
        onConfirm: () => switchView("library"),
      });
    } else {
      switchView("library");
    }
  }

  // Global keyboard handler
  global.addEventListener("keydown", (e) => {
    if (!confirmModal.classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); closeConfirm(); }
      return;
    }
    if (tutorialOverlay && !tutorialOverlay.classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); closeTutorial(true); }
      return;
    }
    if (rulesModal && !rulesModal.classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); closeRulesModal(); }
      return;
    }
    if (!resultOverlay.classList.contains("hidden")) {
      if (e.key === "Enter" && typeof primaryModalAction === "function") {
        e.preventDefault();
        Sound.ui();
        primaryModalAction();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        switchView("library");
        return;
      }
    } else if (!pauseOverlay.classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); togglePauseModal(false); }
      return;
    } else if (!levelDrawer.classList.contains("hidden") && e.key === "Escape") {
      e.preventDefault();
      levelDrawer.classList.add("hidden");
      return;
    } else if (currentView === "play" && currentGame) {
      if (e.key === "Escape") {
        e.preventDefault();
        requestExitPlay();
      } else if ((e.key === "r" || e.key === "R") && currentGame.id !== "word-guess") {
        e.preventDefault();
        Sound.ui();
        retryCurrentLevel();
      }
    }
  });

  // Pause active game automatically if browser tab is backgrounded
  if (global.document && typeof global.document.addEventListener === "function") {
    global.document.addEventListener("visibilitychange", () => {
      if (global.document.hidden && currentView === "play" && isRunActive && !isGamePaused) {
        togglePauseModal(true);
      }
    });
  }

  // Navigation Events
  brandHome.addEventListener("click", () => { Sound.ui(); switchView("home"); });
  navBtns.home.addEventListener("click", () => { Sound.ui(); switchView("home"); });
  navBtns.library.addEventListener("click", () => { Sound.ui(); switchView("library"); });
  navBtns.achievements.addEventListener("click", () => { Sound.ui(); switchView("achievements"); });
  navBtns.progress.addEventListener("click", () => { Sound.ui(); switchView("progress"); });
  topProfileBtn.addEventListener("click", () => { Sound.ui(); switchView("settings"); });
  homeBrowseAllBtn.addEventListener("click", () => { Sound.ui(); switchView("library"); });
  homeViewBadgesBtn.addEventListener("click", () => { Sound.ui(); switchView("achievements"); });

  // Library Filter / Sort / View / Debounced Search
  document.querySelectorAll(".tab-pill[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Sound.ui();
      document.querySelectorAll(".tab-pill[data-filter]").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderLibrary();
    });
  });

  searchInput.addEventListener("input", () => {
    if (searchDebounce) clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      searchQuery = searchInput.value.trim();
      renderLibrary();
    }, 150);
  });

  sortSelect.addEventListener("change", () => {
    sortBy = sortSelect.value || "default";
    renderLibrary();
  });

  viewModeBtn.addEventListener("click", () => {
    Sound.ui();
    const cur = Storage.getSettings().libraryView;
    Storage.updateSetting("libraryView", cur === "list" ? "grid" : "list");
    renderLibrary();
  });

  // Gameplay HUD & Modals
  backToLibraryBtn.addEventListener("click", () => { Sound.ui(); requestExitPlay(); });
  playLevelBadge.addEventListener("click", () => { Sound.ui(); openLevelDrawer(); });
  closeLevelDrawerBtn.addEventListener("click", () => levelDrawer.classList.add("hidden"));
  pauseGameBtn.addEventListener("click", () => { Sound.ui(); closeMoreMenu(); togglePauseModal(); });
  resumeModalBtn.addEventListener("click", () => { Sound.ui(); togglePauseModal(false); });
  pauseRestartBtn.addEventListener("click", () => { Sound.ui(); retryCurrentLevel(); });
  pauseExitBtn.addEventListener("click", () => { Sound.ui(); switchView("library"); });
  tryAgainBtn.addEventListener("click", () => { Sound.ui(); closeMoreMenu(); retryCurrentLevel(); });

  if (closeRulesModalBtn) closeRulesModalBtn.addEventListener("click", () => { Sound.ui(); closeRulesModal(); });
  if (rulesDoneBtn) rulesDoneBtn.addEventListener("click", () => { Sound.ui(); closeRulesModal(); });
  if (rulesReplayTutBtn) {
    rulesReplayTutBtn.addEventListener("click", () => {
      Sound.ui();
      if (rulesModal) rulesModal.classList.add("hidden");
      openTutorial();
    });
  }
  if (tutSkipBtn) tutSkipBtn.addEventListener("click", () => { Sound.ui(); closeTutorial(true); });
  if (tutPrevBtn) tutPrevBtn.addEventListener("click", () => { Sound.ui(); tutIndex -= 1; renderTutorialStep(); });
  if (tutNextBtn) {
    tutNextBtn.addEventListener("click", () => {
      Sound.ui();
      const g = currentGame && Guides && Guides.getGuide(currentGame.id);
      const len = g && g.tutorial ? g.tutorial.length : 0;
      if (tutIndex >= len - 1) closeTutorial(true);
      else { tutIndex += 1; renderTutorialStep(); }
    });
  }

  if (moreActionsBtn && moreActionsMenu) {
    moreActionsBtn.addEventListener("click", (e) => {
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      Sound.ui();
      const willOpen = moreActionsMenu.classList.contains("hidden");
      moreActionsMenu.classList.toggle("hidden", !willOpen);
      if (typeof moreActionsBtn.setAttribute === "function") {
        moreActionsBtn.setAttribute("aria-expanded", String(willOpen));
      }
    });
    if (global.document && typeof global.document.addEventListener === "function") {
      global.document.addEventListener("click", (e) => {
        if (!moreActionsMenu.classList.contains("hidden")) {
          const t = e && e.target;
          if (t !== moreActionsBtn && t !== moreActionsMenu && (!moreActionsMenu.contains || !moreActionsMenu.contains(t))) {
            closeMoreMenu();
          }
        }
      });
    }
  }
  if (moreRulesBtn) {
    moreRulesBtn.addEventListener("click", () => {
      Sound.ui();
      closeMoreMenu();
      openRulesModal();
    });
  }
  if (moreTutorialBtn) {
    moreTutorialBtn.addEventListener("click", () => {
      Sound.ui();
      closeMoreMenu();
      openTutorial();
    });
  }
  if (moreStagesBtn) {
    moreStagesBtn.addEventListener("click", () => {
      Sound.ui();
      closeMoreMenu();
      openLevelDrawer();
    });
  }
  if (moreSoundBtn) {
    moreSoundBtn.addEventListener("click", () => {
      Storage.toggleSound();
      applySettingsToBody();
      Sound.ui();
    });
  }
  if (moreResetBtn) {
    moreResetBtn.addEventListener("click", () => {
      Sound.ui();
      closeMoreMenu();
      openConfirm({
        title: `Reset ${currentGame ? currentGame.title : "Game"}?`,
        message: "Reset all unlocked levels for this game back to Level 1?",
        confirmLabel: "Reset to Lv 1",
        onConfirm: () => resetCurrentGameToLv1(),
      });
    });
  }

  if (typeof global.ResizeObserver === "function" && viewportEl) {
    const ro = new global.ResizeObserver(() => scheduleResizeNotify());
    ro.observe(viewportEl);
  }
  global.addEventListener("resize", scheduleResizeNotify);
  global.addEventListener("orientationchange", scheduleResizeNotify);

  // Confirm Dialog
  confirmCancelBtn.addEventListener("click", closeConfirm);
  confirmOkBtn.addEventListener("click", () => {
    const fn = confirmCallback;
    closeConfirm();
    if (typeof fn === "function") fn();
  });

  // History / Backup / Settings Events
  function downloadBackup() {
    Sound.ui();
    const blob = new Blob([Storage.exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `arcade-backup-${Storage.getLocalDateStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Backup Exported", "Saved JSON progress backup.");
  }

  if (settingsExportBtn) settingsExportBtn.addEventListener("click", downloadBackup);

  if (avatarPhotoInput) {
    avatarPhotoInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 128;
            canvas.height = 128;
            const ctx2d = canvas.getContext("2d");
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx2d.beginPath();
            ctx2d.arc(64, 64, 64, 0, Math.PI * 2);
            ctx2d.clip();
            ctx2d.drawImage(img, sx, sy, minSide, minSide, 0, 0, 128, 128);
            let dataUrl = canvas.toDataURL("image/webp", 0.78);
            if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 52000) {
              dataUrl = canvas.toDataURL("image/jpeg", 0.72);
            }
            if (dataUrl.length > 55000) {
              dataUrl = canvas.toDataURL("image/jpeg", 0.5);
            }
            Storage.updateProfile({ customAvatar: dataUrl });
            updateHeaderChrome();
            renderSettings();
            showToast("Photo Uploaded", "Custom circular avatar saved.");
          } catch (_) {
            showToast("Upload Failed", "Could not process selected image.");
          }
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
      avatarPhotoInput.value = "";
    });
  }

  if (removePhotoBtn) {
    removePhotoBtn.addEventListener("click", () => {
      Sound.ui();
      Storage.updateProfile({ customAvatar: null });
      updateHeaderChrome();
      renderSettings();
      showToast("Photo Removed", "Switched back to illustrated avatar.");
    });
  }

  document.querySelectorAll("#settingsTabs .tab-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      Sound.ui();
      activeSettingsTab = btn.dataset.stab || "audio";
      syncSettingsTabs();
    });
  });

  if (setTouchDpadCb) {
    setTouchDpadCb.addEventListener("change", () => {
      Storage.updateSetting("showTouchDpad", setTouchDpadCb.checked);
      applySettingsToBody();
    });
  }

  importFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const check = Storage.validateBackupPayload(String(reader.result || ""));
      if (!check.ok) {
        showToast("Invalid Backup", check.error);
        importFileInput.value = "";
        return;
      }
      const cleared = Object.values(check.state.games).reduce((acc, r) => acc + r.completedLevels.length, 0);
      openConfirm({
        title: "Restore Backup?",
        message: `Import save for "${check.state.profile.name}" (${cleared} cleared levels)? This replaces current browser progress.`,
        confirmLabel: "Restore Backup",
        onConfirm: () => {
          Storage.importBackup(String(reader.result || ""));
          applySettingsToBody();
          updateHeaderChrome();
          renderSettings();
          showToast("Backup Restored", `${cleared} levels loaded cleanly.`);
        },
      });
      importFileInput.value = "";
    };
    reader.readAsText(file);
  });

  historyFilterSelect.addEventListener("change", () => {
    historyGameFilter = historyFilterSelect.value || "all";
    renderProgress();
  });

  clearHistoryBtn.addEventListener("click", () => {
    openConfirm({
      title: "Clear History Log?",
      message: "Remove the completed runs log? Your unlocked levels and XP remain untouched.",
      confirmLabel: "Clear Log",
      onConfirm: () => {
        Storage.clearHistory();
        renderProgress();
        showToast("History Cleared", "Completed runs log emptied.");
      },
    });
  });

  saveNameBtn.addEventListener("click", () => {
    const val = profileNameInput.value.trim();
    if (!val || val.length < 2) {
      if (profileNameError) {
        profileNameError.textContent = "Please enter at least 2 characters for your display name.";
        profileNameError.classList.remove("hidden");
      }
      return;
    }
    if (profileNameError) profileNameError.classList.add("hidden");
    Sound.ui();
    Storage.updateProfile({ name: val });
    updateHeaderChrome();
    showToast("Profile Updated", `Welcome, ${val}!`);
  });

  setSoundCb.addEventListener("change", () => {
    Storage.updateSetting("soundEnabled", setSoundCb.checked);
    applySettingsToBody();
    Sound.ui();
  });
  setMusicCb.addEventListener("change", () => {
    Storage.updateSetting("musicEnabled", setMusicCb.checked);
    applySettingsToBody();
  });
  if (setMasterVolRange) {
    setMasterVolRange.addEventListener("input", () => {
      const val = Number(setMasterVolRange.value);
      Storage.updateSetting("masterVolume", val);
      if (masterVolLbl) masterVolLbl.textContent = `${val}%`;
      if (Sound.applyVolumes) Sound.applyVolumes();
    });
  }
  if (setSfxVolRange) {
    setSfxVolRange.addEventListener("input", () => {
      const val = Number(setSfxVolRange.value);
      Storage.updateSetting("sfxVolume", val);
      if (sfxVolLbl) sfxVolLbl.textContent = `${val}%`;
      if (Sound.applyVolumes) Sound.applyVolumes();
    });
  }
  if (setMusicVolRange) {
    setMusicVolRange.addEventListener("input", () => {
      const val = Number(setMusicVolRange.value);
      Storage.updateSetting("musicVolume", val);
      if (musicVolLbl) musicVolLbl.textContent = `${val}%`;
      if (Sound.applyVolumes) Sound.applyVolumes();
    });
  }
  if (setTutorialsCb) {
    setTutorialsCb.addEventListener("change", () => {
      Storage.updateSetting("showTutorials", setTutorialsCb.checked);
    });
  }
  if (resetTutorialsBtn) {
    resetTutorialsBtn.addEventListener("click", () => {
      Sound.ui();
      Storage.resetTutorials();
      showToast("Tutorials Reset", "Interactive tutorials will play again when you open a game.");
    });
  }
  if (resetPrefsBtn) {
    resetPrefsBtn.addEventListener("click", () => {
      openConfirm({
        title: "Reset Preferences?",
        message: "Restore audio volumes, motion, hints, and tutorial settings to defaults? Game levels & XP stay safe.",
        confirmLabel: "Reset Preferences",
        onConfirm: () => {
          Storage.resetPreferences();
          applySettingsToBody();
          renderSettings();
          showToast("Preferences Restored", "Settings returned to default values.");
        },
      });
    });
  }
  setReducedMotionCb.addEventListener("change", () => {
    Storage.updateSetting("reducedMotion", setReducedMotionCb.checked);
    applySettingsToBody();
  });
  setKeyHintsCb.addEventListener("change", () => {
    Storage.updateSetting("showKeyHints", setKeyHintsCb.checked);
  });
  setConfirmExitCb.addEventListener("change", () => {
    Storage.updateSetting("confirmExit", setConfirmExitCb.checked);
  });

  soundToggleBtn.addEventListener("click", () => {
    Storage.toggleSound();
    applySettingsToBody();
    Sound.ui();
  });

  resetSingleGameBtn.addEventListener("click", () => {
    const gid = resetGameSelect.value;
    const g = games.find((x) => x.id === gid);
    if (!g) return;
    openConfirm({
      title: `Reset ${g.title}?`,
      message: `Reset all 50 levels of ${g.title} back to Level 1?`,
      confirmLabel: "Reset Game",
      onConfirm: () => {
        Storage.resetGameToLevelOne(gid);
        updateHeaderChrome();
        showToast(`${g.title} Reset`, "Progress reset to Level 1.");
      },
    });
  });

  resetAllDataBtn.addEventListener("click", () => {
    openConfirm({
      title: "Reset ALL Player Data?",
      message: "Permanently wipe all 800 levels, XP, achievements, profile settings, and history?",
      confirmLabel: "Wipe All Data",
      onConfirm: () => {
        Storage.resetAllData();
        applySettingsToBody();
        updateHeaderChrome();
        renderSettings();
        showToast("Data Reset", "Started fresh at Level 1.");
      },
    });
  });

  applySettingsToBody();
  Storage.syncAchievements(games);
  switchView("home");
})(window);
