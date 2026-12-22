(function (global) {
  "use strict";

  // 50 curated 5-letter words progressing from everyday Lv 1-15 words to tricky Lv 38-50 ciphers
  const BANK = [
    // Lv 1-15: Everyday words
    ["APPLE", "Food"], ["CHAIR", "Home"], ["SMILE", "Mood"], ["CLOUD", "Sky"], ["BREAD", "Food"],
    ["TIGER", "Animal"], ["BEACH", "Nature"], ["GRAPE", "Food"], ["LIGHT", "Tech"], ["GREEN", "Color"],
    ["STONE", "Earth"], ["TRAIN", "Travel"], ["MUSIC", "Audio"], ["PLANT", "Nature"], ["WATER", "Earth"],
    // Lv 16-30: Standard words (with repeat letters)
    ["ORBIT", "Space"], ["LASER", "Tech"], ["FLAME", "Fire"], ["COMET", "Space"], ["RIVER", "Nature"],
    ["LEVEL", "Arcade"], ["ROBOT", "Tech"], ["SPEED", "Arcade"], ["CHESS", "Logic"], ["BLOOM", "Nature"],
    ["SHARK", "Animal"], ["FROST", "Weather"], ["CROWN", "Legend"], ["PEARL", "Ocean"], ["QUEST", "Arcade"],
    // Lv 31-37: Challenging words
    ["BRICK", "Build"], ["SOLAR", "Space"], ["STORM", "Weather"], ["VAULT", "Security"], ["LOGIC", "Brain"],
    ["SPARK", "Energy"], ["PRISM", "Light"],
    // Lv 38-50: Expert words (5 shields)
    ["CRYPT", "Security"], ["GLYPH", "Symbol"], ["QUART", "Measure"], ["EPOCH", "Time"], ["MIRTH", "Mood"],
    ["KNACK", "Skill"], ["PSALM", "Verse"], ["SYNTH", "Audio"], ["WALTZ", "Dance"], ["PIQUE", "Edge"],
    ["PLUME", "Flight"], ["QUASH", "Action"], ["NEXUS", "Core"],
  ];

  const LEVELS = BANK.map(([word, hint], idx) => {
    const level = idx + 1;
    const maxMisses = level >= 38 ? 5 : 6;
    return {
      level,
      word,
      hint,
      maxMisses,
      objective: `Crack the 5-letter vault word in ${maxMisses} tries (Clue: ${hint}${level <= 10 ? " · Starter letter lit" : ""}).`,
    };
  });

  const KB_ROWS = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACK"],
  ];

  function evaluateWordleGuess(secret, guess) {
    const result = Array(5).fill("absent");
    const counts = {};
    for (let i = 0; i < 5; i++) {
      if (guess[i] === secret[i]) {
        result[i] = "exact";
      } else {
        counts[secret[i]] = (counts[secret[i]] || 0) + 1;
      }
    }
    for (let i = 0; i < 5; i++) {
      if (result[i] === "exact") continue;
      const ch = guess[i];
      if (counts[ch] > 0) {
        result[i] = "present";
        counts[ch] -= 1;
      }
    }
    return result;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const target = cfg.word;
    let rows = [];
    let rowEls = [];
    let activeRow = 0;
    let activeGuess = ["", "", "", "", ""];
    let lockedSpots = new Set();
    let confirmedSpots = new Set();
    let penaltyShields = 0;
    let triedWords = new Set();
    let keyStates = {};
    let hintUsed = false;
    let revealing = false;
    let finished = false;
    let paused = false;
    let cellGrid = [];
    let lockSegs = [];
    let keyBtns = {};
    let statusEl = null;
    let gridWrap = null;
    let hintBtn = null;
    const timers = new Set();

    function later(fn, ms) {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    }

    function effectiveMaxTries() {
      return Math.max(1, cfg.maxMisses - penaltyShields);
    }

    function setNote(text, isWarn) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `phase-pill ${isWarn ? "phase-watch" : "phase-go"}`;
    }

    function triggerShake(msg) {
      setNote(msg, true);
      if (gridWrap) {
        gridWrap.classList.remove("shake");
        gridWrap.classList.add("shake");
        later(() => {
          if (gridWrap) gridWrap.classList.remove("shake");
        }, 300);
      }
      global.ArcadeSound.oops();
    }

    function updateShieldGauge() {
      const allowed = effectiveMaxTries();
      const usedTotal = rows.length + penaltyShields;
      const remaining = Math.max(0, cfg.maxMisses - usedTotal);
      lockSegs.forEach((seg, idx) => {
        const cracked = idx < rows.length || idx >= allowed;
        seg.setAttribute("stroke", cracked ? "#ef4444" : "#22c55e");
        seg.setAttribute("opacity", idx < cfg.maxMisses ? "0.95" : "0.25");
      });
      rowEls.forEach((rEl, rIdx) => {
        rEl.classList.toggle("shield-lost", rIdx >= allowed);
      });
      ctx.updateStat("lives", `${remaining}/${cfg.maxMisses}`);
      if (typeof ctx.updateProgress === "function") {
        const ratio = finished && rows.some((r) => r.word === target) ? 1 : Math.min(0.95, confirmedSpots.size / 5);
        ctx.updateProgress(ratio, `${confirmedSpots.size}/5 Locked · Try ${rows.length}/${allowed}`);
      }
    }

    function paintBoard() {
      for (let r = 0; r < cfg.maxMisses; r++) {
        for (let c = 0; c < 5; c++) {
          const box = cellGrid[r][c];
          if (r < rows.length) {
            box.textContent = rows[r].word[c];
            if (!rows[r].revealing) {
              box.className = `wv-cell ${rows[r].evals[c]}`;
            }
          } else if (r === activeRow) {
            const ch = activeGuess[c] || "";
            box.textContent = ch;
            if (lockedSpots.has(c) && ch) {
              box.className = "wv-cell exact starter-clue";
            } else {
              box.className = ch ? "wv-cell filled" : "wv-cell";
            }
          } else {
            box.textContent = "";
            box.className = "wv-cell";
          }
        }
      }
      Object.keys(keyBtns).forEach((k) => {
        const st = keyStates[k];
        keyBtns[k].className = st ? `qkey ${st}` : "qkey";
      });
      if (hintBtn && !finished) {
        const remaining = effectiveMaxTries() - rows.length;
        hintBtn.disabled = remaining <= 1;
      }
      updateShieldGauge();
    }

    function upgradeKey(ch, state) {
      const rank = { exact: 3, present: 2, absent: 1 };
      const cur = keyStates[ch];
      if (!cur || rank[state] > rank[cur]) keyStates[ch] = state;
    }

    function submitGuess() {
      if (finished || paused || revealing) return;
      if (activeGuess.some((ch) => !ch)) {
        triggerShake("Fill all 5 letters first");
        return;
      }
      const guessStr = activeGuess.join("");
      if (triedWords.has(guessStr)) {
        triggerShake(`Already tried "${guessStr}"!`);
        return;
      }

      triedWords.add(guessStr);
      revealing = true;
      const evals = evaluateWordleGuess(target, guessStr);
      const rowIndex = rows.length;
      rows.push({ word: guessStr, evals, revealing: true });

      for (let i = 0; i < 5; i++) {
        if (evals[i] === "exact") confirmedSpots.add(i);
      }

      // Smooth 120ms-staggered tile flip reveal before resolving win/loss
      for (let c = 0; c < 5; c++) {
        const cell = cellGrid[rowIndex][c];
        cell.textContent = guessStr[c];
        later(() => {
          cell.className = `wv-cell flip-reveal ${evals[c]}`;
          upgradeKey(guessStr[c], evals[c]);
          if (keyBtns[guessStr[c]]) keyBtns[guessStr[c]].className = `qkey ${keyStates[guessStr[c]]}`;
          global.ArcadeSound.flip();
        }, c * 120);
      }

      later(() => {
        if (rows[rowIndex]) rows[rowIndex].revealing = false;
        revealing = false;
        activeGuess = ["", "", "", "", ""];
        lockedSpots = new Set();
        activeRow = rows.length;

        const allowed = effectiveMaxTries();
        if (guessStr === target) {
          finished = true;
          if (hintBtn) hintBtn.disabled = true;
          paintBoard();
          global.ArcadeSound.match();
          const used = rows.length;
          const stars = used <= 3 && !hintUsed ? 3 : used <= allowed - 1 ? 2 : 1;
          setNote(`UNLOCKED "${target}"`, false);
          ctx.onWin({ stars, summary: `Cracked "${target}" in ${used}/${allowed} tries` });
        } else if (rows.length >= allowed) {
          finished = true;
          if (hintBtn) hintBtn.disabled = true;
          paintBoard();
          global.ArcadeSound.oops();
          setNote(`ANSWER: ${target}`, true);
          ctx.onFail({ summary: `Vault locked! Word was "${target}"` });
        } else {
          paintBoard();
          global.ArcadeSound.click();
          setNote(`CLUE: ${cfg.hint.toUpperCase()}`, false);
        }
      }, 4 * 120 + 190);
    }

    function pressKey(key) {
      if (finished || paused || revealing) return;
      if (key === "ENTER") {
        submitGuess();
      } else if (key === "BACK") {
        for (let i = 4; i >= 0; i--) {
          if (!lockedSpots.has(i) && activeGuess[i]) {
            activeGuess[i] = "";
            global.ArcadeSound.ui();
            paintBoard();
            break;
          }
        }
      } else if (/^[A-Z]$/.test(key)) {
        const nextOpen = activeGuess.findIndex((v) => !v);
        if (nextOpen >= 0) {
          // If starter clue already locked preceding index with the same letter on clean row, advance seamlessly
          const prevLockedMatch = nextOpen > 0 && lockedSpots.has(nextOpen - 1)
            && activeGuess[nextOpen - 1] === key
            && activeGuess.slice(nextOpen).every((v) => !v)
            && !activeGuess.slice(0, nextOpen - 1).some((v, idx) => v && !lockedSpots.has(idx));
          if (prevLockedMatch) {
            global.ArcadeSound.ui();
            return;
          }
          activeGuess[nextOpen] = key;
          global.ArcadeSound.ui();
          paintBoard();
        }
      }
    }

    function useLetterHint() {
      if (finished || paused || revealing) return;
      const remaining = effectiveMaxTries() - rows.length;
      if (remaining <= 1) {
        triggerShake("Need >1 shield for Reveal!");
        return;
      }
      const unrevealed = [0, 1, 2, 3, 4].filter((i) => !confirmedSpots.has(i) && !lockedSpots.has(i));
      if (!unrevealed.length) return;
      const spot = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      hintUsed = true;
      penaltyShields += 1;
      confirmedSpots.add(spot);
      lockedSpots.add(spot);
      activeGuess[spot] = target[spot];
      upgradeKey(target[spot], "exact");
      setNote(`REVEALED SPOT ${spot + 1}: "${target[spot]}" (-1 SHIELD)`, false);
      global.ArcadeSound.ui();
      paintBoard();
    }

    function onKeyDown(e) {
      if (finished || paused || revealing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Enter") { e.preventDefault(); pressKey("ENTER"); }
      else if (e.key === "Backspace") { e.preventDefault(); pressKey("BACK"); }
      else if (/^[a-zA-Z]$/.test(e.key)) { pressKey(e.key.toUpperCase()); }
    }

    function start() {
      clearTimers();
      rows = [];
      rowEls = [];
      activeRow = 0;
      activeGuess = ["", "", "", "", ""];
      lockedSpots = new Set();
      confirmedSpots = new Set();
      penaltyShields = 0;
      triedWords = new Set();
      keyStates = {};
      hintUsed = false;
      revealing = false;
      finished = false;
      paused = false;
      cellGrid = [];
      keyBtns = {};
      container.innerHTML = "";

      // Stages 1-10 reveal 1 starter clue letter cleanly in the first row
      if (cfg.level <= 10) {
        const starterSpot = (cfg.level - 1) % 5;
        activeGuess[starterSpot] = target[starterSpot];
        lockedSpots.add(starterSpot);
        confirmedSpots.add(starterSpot);
        upgradeKey(target[starterSpot], "exact");
      }

      ctx.initStats([
        { key: "lives", label: "Shields", value: `${cfg.maxMisses}/${cfg.maxMisses}` },
        { key: "len", label: "Word", value: "5 Letters" },
      ]);

      const stageWrap = document.createElement("div");
      stageWrap.className = "wv-stage";

      const topStrip = document.createElement("div");
      topStrip.className = "ingame-bar";

      const gaugeWrap = document.createElement("div");
      gaugeWrap.className = "vault-gauge";
      gaugeWrap.innerHTML = `
        <svg viewBox="0 0 64 32" width="48" height="24" aria-hidden="true">
          <line x1="6" y1="26" x2="14" y2="26" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="16" y1="18" x2="24" y2="18" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="26" y1="10" x2="34" y2="10" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="36" y1="10" x2="44" y2="10" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="46" y1="18" x2="54" y2="18" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="56" y1="26" x2="60" y2="26" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
        </svg>
      `;
      lockSegs = gaugeWrap.querySelectorAll(".vseg");

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = `CLUE: ${cfg.hint.toUpperCase()}`;

      hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "btn btn-ghost btn-sm";
      hintBtn.textContent = "💡 Reveal Letter (-1 Shield)";
      hintBtn.addEventListener("click", useLetterHint);

      topStrip.appendChild(gaugeWrap);
      topStrip.appendChild(statusEl);
      topStrip.appendChild(hintBtn);
      stageWrap.appendChild(topStrip);

      gridWrap = document.createElement("div");
      gridWrap.className = "wv-grid";
      for (let r = 0; r < cfg.maxMisses; r++) {
        const rowEl = document.createElement("div");
        rowEl.className = "wv-row";
        const rowCells = [];
        for (let c = 0; c < 5; c++) {
          const cell = document.createElement("div");
          cell.className = "wv-cell";
          cell.dataset.row = String(r);
          cell.dataset.col = String(c);
          rowCells.push(cell);
          rowEl.appendChild(cell);
        }
        rowEls.push(rowEl);
        cellGrid.push(rowCells);
        gridWrap.appendChild(rowEl);
      }
      stageWrap.appendChild(gridWrap);

      const kb = document.createElement("div");
      kb.className = "qwerty-kb";
      KB_ROWS.forEach((rowKeys) => {
        const rowEl = document.createElement("div");
        rowEl.className = "qwerty-row";
        rowKeys.forEach((k) => {
          const b = document.createElement("button");
          b.type = "button";
          const isWide = k === "ENTER" || k === "BACK";
          b.className = isWide ? "qkey qkey-wide" : "qkey";
          b.textContent = k === "BACK" ? "⌫" : k === "ENTER" ? "GO" : k;
          b.setAttribute("aria-label", k);
          b.addEventListener("click", () => pressKey(k));
          if (!isWide) keyBtns[k] = b;
          rowEl.appendChild(b);
        });
        kb.appendChild(rowEl);
      });
      stageWrap.appendChild(kb);
      container.appendChild(stageWrap);
      paintBoard();
    }

    global.addEventListener("keydown", onKeyDown);
    start();

    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      evaluateGuess: evaluateWordleGuess,
      unmount: () => {
        clearTimers();
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "word-guess",
    title: "Word Vault",
    category: "Word Puzzle",
    group: "memory",
    cover: "assets/covers/word-guess.svg",
    summary: "50 5-letter deduction vaults with color clues, QWERTY pad & shield gauge.",
    levels: LEVELS,
    mount,
  });
})(window);
