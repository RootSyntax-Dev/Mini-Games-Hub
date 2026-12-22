(function (global) {
  "use strict";

  const games = global.ArcadeGames || [];
  const Storage = global.ArcadeStorage;
  const Sound = global.ArcadeSound;

  const libraryView = document.getElementById("libraryView");
  const historyView = document.getElementById("historyView");
  const playView = document.getElementById("playView");
  const navLibraryBtn = document.getElementById("navLibraryBtn");
  const navHistoryBtn = document.getElementById("navHistoryBtn");
  const brandHome = document.getElementById("brandHome");
  const soundToggleBtn = document.getElementById("soundToggleBtn");

  const heroBanner = document.getElementById("heroBanner");
  const gamesGrid = document.getElementById("gamesGrid");
  const searchInput = document.getElementById("searchInput");
  const globalProgressText = document.getElementById("globalProgressText");
  const historyBadgeCount = document.getElementById("historyBadgeCount");

  const masteryGrid = document.getElementById("masteryGrid");
  const historyStatsRow = document.getElementById("historyStatsRow");
  const historyFilterSelect = document.getElementById("historyFilterSelect");
  const historyShownCount = document.getElementById("historyShownCount");
  const historyList = document.getElementById("historyList");
  const historySummaryLabel = document.getElementById("historySummaryLabel");
  const exportSaveBtn = document.getElementById("exportSaveBtn");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");

  const backToLibraryBtn = document.getElementById("backToLibraryBtn");
  const playGameTitle = document.getElementById("playGameTitle");
  const playLevelBadge = document.getElementById("playLevelBadge");
  const playObjective = document.getElementById("playObjective");
  const playStats = document.getElementById("playStats");
  const levelStrip = document.getElementById("levelStrip");
  const tryAgainBtn = document.getElementById("tryAgainBtn");
  const resetGameBtn = document.getElementById("resetGameBtn");
  const gameMount = document.getElementById("gameMount");

  const levelDrawer = document.getElementById("levelDrawer");
  const levelDrawerTitle = document.getElementById("levelDrawerTitle");
  const levelDrawerGrid = document.getElementById("levelDrawerGrid");
  const closeLevelDrawerBtn = document.getElementById("closeLevelDrawerBtn");

  const resultOverlay = document.getElementById("resultOverlay");
  const resultStars = document.getElementById("resultStars");
  const resultHeading = document.getElementById("resultHeading");
  const resultSubtext = document.getElementById("resultSubtext");
  const resultActions = document.getElementById("resultActions");

  let activeFilter = "all";
  let historyGameFilter = "all";
  let searchQuery = "";
  let currentGame = null;
  let currentLevel = 1;
  let activeInstance = null;
  let statValueNodes = {};
  let primaryModalAction = null;

  function updateSoundButton() {
    soundToggleBtn.textContent = Storage.isSoundEnabled() ? "Sound: ON" : "Sound: OFF";
  }

  function updateChromeStats() {
    const stats = Storage.getGlobalStats(games);
    globalProgressText.textContent = `${stats.cleared}/${stats.total}`;
    historyBadgeCount.textContent = String(stats.historyCount);
  }

  function unmountActive() {
    if (activeInstance && typeof activeInstance.unmount === "function") {
      activeInstance.unmount();
    }
    activeInstance = null;
    statValueNodes = {};
    primaryModalAction = null;
    gameMount.innerHTML = "";
    playStats.innerHTML = "";
    resultOverlay.classList.add("hidden");
    levelDrawer.classList.add("hidden");
  }

  function switchTab(tabName) {
    unmountActive();
    libraryView.classList.toggle("hidden", tabName !== "library");
    historyView.classList.toggle("hidden", tabName !== "history");
    playView.classList.toggle("hidden", tabName !== "play");
    navLibraryBtn.classList.toggle("active", tabName === "library");
    navHistoryBtn.classList.toggle("active", tabName === "history");

    if (tabName === "library") renderLibrary();
    else if (tabName === "history") renderHistory();
  }

  function renderResumeBar() {
    const stats = Storage.getGlobalStats(games);
    const featured = stats.lastPlayedGameId
      ? games.find((g) => g.id === stats.lastPlayedGameId)
      : null;

    if (!featured) {
      heroBanner.classList.add("hidden");
      heroBanner.innerHTML = "";
      return;
    }

    const prog = Storage.getGameProgress(featured.id);
    heroBanner.classList.remove("hidden");
    heroBanner.innerHTML = `
      <div class="resume-meta">
        <img class="resume-thumb" src="${featured.cover}" alt="${featured.title}" />
        <div>
          <div class="resume-tag">Continue Playing</div>
          <div class="resume-title">${featured.title} &middot; Level ${prog.nextLevel}</div>
          <div class="resume-sub">${prog.completedLevels.length} of ${featured.levels.length} levels cleared</div>
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="heroLaunchBtn">
        Resume Level ${prog.nextLevel}
      </button>
    `;
    heroBanner.querySelector("#heroLaunchBtn").addEventListener("click", () => {
      Sound.ui();
      openGame(featured);
    });
  }

  function renderLibrary() {
    updateChromeStats();
    renderResumeBar();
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
        (g) => g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)
      );
    }

    // Sort favorited titles first when viewing all
    if (activeFilter === "all" && !searchQuery) {
      filtered.sort((a, b) => Number(Storage.isFavorite(b.id)) - Number(Storage.isFavorite(a.id)));
    }

    if (!filtered.length) {
      gamesGrid.innerHTML = `<p class="view-sub">No matching games found.</p>`;
      return;
    }

    filtered.forEach((game) => {
      const prog = Storage.getGameProgress(game.id);
      const done = prog.completedLevels.length;
      const total = game.levels.length;
      const pct = Math.round((done / total) * 100);
      const isFav = Storage.isFavorite(game.id);
      const playText =
        done === total ? `Play Lv ${prog.nextLevel}` : done > 0 ? `Continue Lv ${prog.nextLevel}` : "Play";

      const card = document.createElement("article");
      card.className = "tile-card";
      card.innerHTML = `
        <div class="tile-cover">
          <img class="tile-cover-img" src="${game.cover}" alt="${game.title} cover" />
          <button type="button" class="fav-btn${isFav ? " fav" : ""}" data-act="fav" title="Bookmark game">${isFav ? "★" : "☆"}</button>
          <span class="tile-cat">${game.category}</span>
        </div>
        <div class="tile-body">
          <div class="tile-title">${game.title}</div>
          <p class="tile-desc">${game.summary}</p>
          <div class="tile-progress-row">
            <div class="tile-track"><div class="tile-fill" style="width:${pct}%"></div></div>
            <span class="pip-label">Lv ${done}/${total}</span>
          </div>
          <div class="tile-footer">
            <button type="button" class="btn btn-primary btn-sm" data-act="play">${playText}</button>
            ${
              done > 0
                ? `<button type="button" class="btn btn-ghost btn-sm" data-act="reset" title="Reset progress to Level 1">Reset Lv 1</button>`
                : ""
            }
          </div>
        </div>
      `;

      card.querySelector('[data-act="fav"]').addEventListener("click", () => {
        Sound.ui();
        Storage.toggleFavorite(game.id);
        renderLibrary();
      });

      card.querySelector('[data-act="play"]').addEventListener("click", () => {
        Sound.ui();
        openGame(game);
      });

      const resetBtn = card.querySelector('[data-act="reset"]');
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          Sound.ui();
          Storage.resetGameToLevelOne(game.id);
          openGame(game, 1);
        });
      }
      gamesGrid.appendChild(card);
    });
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

  function renderHistory() {
    updateChromeStats();
    populateHistoryFilter();
    const globalStats = Storage.getGlobalStats(games);
    const allHistory = Storage.getHistory();
    const filteredHistory =
      historyGameFilter === "all"
        ? allHistory
        : allHistory.filter((entry) => entry.gameId === historyGameFilter);

    const avgStars =
      allHistory.length > 0
        ? (allHistory.reduce((acc, h) => acc + (h.stars || 1), 0) / allHistory.length).toFixed(1)
        : "—";
    const gamesPlayed = games.filter((g) => Storage.getGameProgress(g.id).completedLevels.length > 0).length;

    if (historyStatsRow) {
      historyStatsRow.innerHTML = `
        <div class="history-kpi"><span class="history-kpi-label">Cleared</span><span class="history-kpi-val">${globalStats.cleared}/${globalStats.total}</span></div>
        <div class="history-kpi"><span class="history-kpi-label">Avg Rating</span><span class="history-kpi-val">${avgStars} ★</span></div>
        <div class="history-kpi"><span class="history-kpi-label">Games Played</span><span class="history-kpi-val">${gamesPlayed}/${games.length}</span></div>
      `;
    }

    masteryGrid.innerHTML = "";
    games.forEach((game) => {
      const prog = Storage.getGameProgress(game.id);
      const pct = Math.round((prog.completedLevels.length / game.levels.length) * 100);
      const chip = document.createElement("div");
      chip.className = "mastery-chip";
      chip.innerHTML = `
        <div class="mastery-top">
          <span>${game.title}</span>
          <span class="pip-label">${prog.completedLevels.length}/${game.levels.length}</span>
        </div>
        <div class="tile-track"><div class="tile-fill" style="width:${pct}%"></div></div>
      `;
      masteryGrid.appendChild(chip);
    });

    historySummaryLabel.textContent = `${allHistory.length} saved milestone${allHistory.length === 1 ? "" : "s"}`;
    const visible = filteredHistory.slice(0, 50);
    if (historyShownCount) {
      historyShownCount.textContent = filteredHistory.length > 50
        ? `Latest 50 of ${filteredHistory.length}`
        : `${visible.length} shown`;
    }
    historyList.innerHTML = "";

    if (visible.length === 0) {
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
            <strong>${entry.gameTitle}</strong>
            <span class="view-sub"> &mdash; ${entry.summary}</span>
          </div>
        </div>
        <div>
          <span class="history-stars">${starsStr}</span>
          <span class="view-sub" style="margin-left: 10px">${entry.completedAt}</span>
        </div>
      `;
      frag.appendChild(row);
    });
    historyList.appendChild(frag);
  }

  function renderLevelStrip() {
    if (!currentGame) return;
    const prog = Storage.getGameProgress(currentGame.id);
    const total = currentGame.levels.length;
    const highestAllowed = Math.min(
      total,
      prog.completedLevels.length ? Math.max(...prog.completedLevels) + 1 : 1
    );
    levelStrip.innerHTML = "";

    // Show clean compact window of 6 levels around currentLevel + "All 50" button
    const start = Math.max(1, Math.min(total - 5, currentLevel - 2));
    const end = Math.min(total, start + 5);

    for (let lv = start; lv <= end; lv++) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isDone = prog.completedLevels.includes(lv);
      const isCurrent = lv === currentLevel;
      const isUnlocked = lv <= highestAllowed || isDone || isCurrent;
      btn.className = `lvl-pill${isDone ? " completed" : ""}${isCurrent ? " current" : ""}`;
      btn.textContent = isDone ? `✓ ${lv}` : `${lv}`;
      btn.disabled = !isUnlocked;
      btn.addEventListener("click", () => {
        Sound.ui();
        launchLevel(lv);
      });
      levelStrip.appendChild(btn);
    }

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "lvl-pill";
    allBtn.textContent = `All 1–${total} ▾`;
    allBtn.addEventListener("click", () => {
      Sound.ui();
      openLevelDrawer();
    });
    levelStrip.appendChild(allBtn);
  }

  function openLevelDrawer() {
    if (!currentGame) return;
    const prog = Storage.getGameProgress(currentGame.id);
    const total = currentGame.levels.length;
    const highestAllowed = Math.min(
      total,
      prog.completedLevels.length ? Math.max(...prog.completedLevels) + 1 : 1
    );

    levelDrawerTitle.textContent = `${currentGame.title} — Stages (1–${total})`;
    levelDrawerGrid.innerHTML = "";

    for (let lv = 1; lv <= total; lv++) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isDone = prog.completedLevels.includes(lv);
      const isCurrent = lv === currentLevel;
      const isUnlocked = lv <= highestAllowed || isDone || isCurrent;
      btn.className = `lvl-pill${isDone ? " completed" : ""}${isCurrent ? " current" : ""}`;
      btn.textContent = isDone ? `✓ ${lv}` : isUnlocked ? `${lv}` : `🔒 ${lv}`;
      btn.disabled = !isUnlocked;
      btn.addEventListener("click", () => {
        Sound.ui();
        levelDrawer.classList.add("hidden");
        launchLevel(lv);
      });
      levelDrawerGrid.appendChild(btn);
    }
    levelDrawer.classList.remove("hidden");
  }

  function showResultModal({ won, stars, summary }) {
    resultOverlay.classList.remove("hidden");
    resultActions.innerHTML = "";
    primaryModalAction = null;

    let primaryBtn = null;

    if (won) {
      resultStars.textContent = "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));
      resultHeading.textContent = `Level ${currentLevel} Complete`;
      resultSubtext.textContent = summary;

      const hasNext = currentLevel < currentGame.levels.length;
      if (hasNext) {
        const nextAction = () => launchLevel(currentLevel + 1);
        primaryBtn = document.createElement("button");
        primaryBtn.type = "button";
        primaryBtn.className = "btn btn-primary";
        primaryBtn.textContent = `Next: Level ${currentLevel + 1} (Enter)`;
        primaryBtn.addEventListener("click", nextAction);
        resultActions.appendChild(primaryBtn);
        primaryModalAction = nextAction;
      }

      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "btn btn-ghost";
      retryBtn.textContent = "Try Again";
      retryBtn.addEventListener("click", retryCurrentLevel);
      resultActions.appendChild(retryBtn);

      if (!hasNext) {
        const resetAction = () => resetCurrentGameToLv1();
        primaryBtn = document.createElement("button");
        primaryBtn.type = "button";
        primaryBtn.className = "btn btn-primary";
        primaryBtn.textContent = "Reset to Lv 1 (Enter)";
        primaryBtn.addEventListener("click", resetAction);
        resultActions.appendChild(primaryBtn);
        primaryModalAction = resetAction;
      }
    } else {
      resultStars.textContent = "✕";
      resultHeading.textContent = `Level ${currentLevel} Failed`;
      resultSubtext.textContent = summary;

      primaryBtn = document.createElement("button");
      primaryBtn.type = "button";
      primaryBtn.className = "btn btn-primary";
      primaryBtn.textContent = "Try Again (Enter)";
      primaryBtn.addEventListener("click", retryCurrentLevel);
      resultActions.appendChild(primaryBtn);
      primaryModalAction = retryCurrentLevel;

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn btn-subtle-danger";
      resetBtn.textContent = "Reset Lv 1";
      resetBtn.addEventListener("click", resetCurrentGameToLv1);
      resultActions.appendChild(resetBtn);
    }

    const libBtn = document.createElement("button");
    libBtn.type = "button";
    libBtn.className = "btn btn-ghost";
    libBtn.textContent = "Games";
    libBtn.addEventListener("click", () => switchTab("library"));
    resultActions.appendChild(libBtn);

    if (primaryBtn && typeof primaryBtn.focus === "function") {
      setTimeout(() => primaryBtn.focus(), 20);
    }
  }

  function launchLevel(levelNumber) {
    if (!currentGame) return;
    unmountActive();
    currentLevel = levelNumber;
    Storage.setLastPlayed(currentGame.id);

    const lvlCfg = currentGame.levels[levelNumber - 1] || currentGame.levels[0];
    playGameTitle.textContent = currentGame.title;
    playLevelBadge.textContent = `LV ${levelNumber}/${currentGame.levels.length} ▾`;
    playObjective.textContent = lvlCfg.objective;
    renderLevelStrip();

    const ctx = {
      initStats: (items) => {
        playStats.innerHTML = "";
        statValueNodes = {};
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
      onWin: ({ stars = 3, summary = "" }) => {
        Sound.win();
        Storage.recordLevelCompletion({
          gameId: currentGame.id,
          gameTitle: currentGame.title,
          level: currentLevel,
          stars,
          summary,
        });
        updateChromeStats();
        renderLevelStrip();
        showResultModal({ won: true, stars, summary });
      },
      onFail: ({ summary = "Try again!" }) => {
        Sound.fail();
        showResultModal({ won: false, stars: 0, summary });
      },
    };

    activeInstance = currentGame.mount(gameMount, ctx, levelNumber);
  }

  function openGame(game, explicitLevel) {
    currentGame = game;
    const prog = Storage.getGameProgress(game.id);
    switchTab("play");
    launchLevel(explicitLevel || prog.nextLevel);
  }

  function retryCurrentLevel() {
    resultOverlay.classList.add("hidden");
    primaryModalAction = null;
    if (activeInstance && typeof activeInstance.restart === "function") {
      activeInstance.restart();
    } else if (currentGame) {
      launchLevel(currentLevel);
    }
  }

  function resetCurrentGameToLv1() {
    if (!currentGame) return;
    Storage.resetGameToLevelOne(currentGame.id);
    updateChromeStats();
    launchLevel(1);
  }

  // Global keyboard handler: Enter triggers modal action cleanly; Escape exits modal/game; R retries
  global.addEventListener("keydown", (e) => {
    if (!resultOverlay.classList.contains("hidden")) {
      if (e.key === "Enter" && typeof primaryModalAction === "function") {
        e.preventDefault();
        Sound.ui();
        primaryModalAction();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        switchTab("library");
        return;
      }
    } else if (!levelDrawer.classList.contains("hidden") && e.key === "Escape") {
      e.preventDefault();
      levelDrawer.classList.add("hidden");
      return;
    } else if (!playView.classList.contains("hidden") && currentGame) {
      if (e.key === "Escape") {
        e.preventDefault();
        switchTab("library");
      } else if ((e.key === "r" || e.key === "R") && currentGame.id !== "word-guess") {
        e.preventDefault();
        Sound.ui();
        retryCurrentLevel();
      }
    }
  });

  document.querySelectorAll(".tab-pill[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Sound.ui();
      document.querySelectorAll(".tab-pill[data-filter]").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderLibrary();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim();
      renderLibrary();
    });
  }

  navLibraryBtn.addEventListener("click", () => { Sound.ui(); switchTab("library"); });
  navHistoryBtn.addEventListener("click", () => { Sound.ui(); switchTab("history"); });
  backToLibraryBtn.addEventListener("click", () => { Sound.ui(); switchTab("library"); });
  brandHome.addEventListener("click", () => { Sound.ui(); switchTab("library"); });
  playLevelBadge.addEventListener("click", () => { Sound.ui(); openLevelDrawer(); });
  closeLevelDrawerBtn.addEventListener("click", () => levelDrawer.classList.add("hidden"));

  tryAgainBtn.addEventListener("click", () => { Sound.ui(); retryCurrentLevel(); });
  resetGameBtn.addEventListener("click", () => { Sound.ui(); resetCurrentGameToLv1(); });

  if (exportSaveBtn) {
    exportSaveBtn.addEventListener("click", () => {
      Sound.ui();
      const blob = new Blob([Storage.exportJson()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "arcade-save-backup.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  if (historyFilterSelect) {
    historyFilterSelect.addEventListener("change", () => {
      historyGameFilter = historyFilterSelect.value || "all";
      renderHistory();
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    Sound.ui();
    Storage.clearHistory();
    renderHistory();
  });

  soundToggleBtn.addEventListener("click", () => {
    Storage.toggleSound();
    updateSoundButton();
    Sound.ui();
  });

  updateSoundButton();
  switchTab("library");
})(window);
