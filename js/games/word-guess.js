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
      objective: `Deduce the 5-letter vault word in ${maxMisses} tries (Clue: ${hint}).`,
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
    let activeRow = 0;
    let activeGuess = [];
    let triedWords = new Set();
    let keyStates = {};
    let hintUsed = false;
    let finished = false;
    let paused = false;
    let cellGrid = [];
    let lockSegs = [];
    let keyBtns = {};
    let statusEl = null;
    let gridWrap = null;
    let hintBtn = null;
    let shakeTimer = null;

    function clearTimers() {
      if (shakeTimer !== null) {
        clearTimeout(shakeTimer);
        shakeTimer = null;
      }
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
        clearTimers();
        shakeTimer = setTimeout(() => {
          if (gridWrap) gridWrap.classList.remove("shake");
          shakeTimer = null;
        }, 300);
      }
      global.ArcadeSound.oops();
    }

    function updateShieldGauge() {
      const used = rows.length;
      lockSegs.forEach((seg, idx) => {
        const cracked = idx < used;
        seg.setAttribute("stroke", cracked ? "#ef4444" : "#22c55e");
        seg.setAttribute("opacity", idx < cfg.maxMisses ? "0.95" : "0.25");
      });
      ctx.updateStat("lives", `${cfg.maxMisses - used}/${cfg.maxMisses}`);
    }

    function paintBoard() {
      for (let r = 0; r < cfg.maxMisses; r++) {
        for (let c = 0; c < 5; c++) {
          const box = cellGrid[r][c];
          if (r < rows.length) {
            box.textContent = rows[r].word[c];
            box.className = `wv-cell ${rows[r].evals[c]}`;
          } else if (r === activeRow) {
            const ch = activeGuess[c] || "";
            box.textContent = ch;
            box.className = ch ? "wv-cell filled" : "wv-cell";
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
      updateShieldGauge();
    }

    function upgradeKey(ch, state) {
      const rank = { exact: 3, present: 2, absent: 1 };
      const cur = keyStates[ch];
      if (!cur || rank[state] > rank[cur]) keyStates[ch] = state;
    }

    function submitGuess() {
      if (finished || paused) return;
      if (activeGuess.length < 5) {
        triggerShake("Enter 5 letters first");
        return;
      }
      const guessStr = activeGuess.join("");
      if (triedWords.has(guessStr)) {
        triggerShake(`Already tried "${guessStr}"!`);
        return;
      }

      triedWords.add(guessStr);
      const evals = evaluateWordleGuess(target, guessStr);
      rows.push({ word: guessStr, evals });
      for (let i = 0; i < 5; i++) upgradeKey(guessStr[i], evals[i]);

      activeGuess = [];
      activeRow = rows.length;
      paintBoard();

      if (guessStr === target) {
        finished = true;
        if (hintBtn) hintBtn.disabled = true;
        global.ArcadeSound.match();
        const used = rows.length;
        const stars = used <= 3 && !hintUsed ? 3 : used <= cfg.maxMisses - 1 ? 2 : 1;
        setNote(`UNLOCKED "${target}"`, false);
        ctx.onWin({ stars, summary: `Cracked "${target}" in ${used}/${cfg.maxMisses} tries` });
      } else if (rows.length >= cfg.maxMisses) {
        finished = true;
        if (hintBtn) hintBtn.disabled = true;
        global.ArcadeSound.oops();
        setNote(`ANSWER: ${target}`, true);
        ctx.onFail({ summary: `Vault locked! Word was "${target}"` });
      } else {
        global.ArcadeSound.click();
        setNote(`CLUE: ${cfg.hint.toUpperCase()}`, false);
      }
    }

    function pressKey(key) {
      if (finished || paused) return;
      if (key === "ENTER") {
        submitGuess();
      } else if (key === "BACK") {
        if (activeGuess.length > 0) {
          activeGuess.pop();
          global.ArcadeSound.ui();
          paintBoard();
        }
      } else if (/^[A-Z]$/.test(key)) {
        if (activeGuess.length < 5) {
          activeGuess.push(key);
          global.ArcadeSound.ui();
          paintBoard();
        }
      }
    }

    function useLetterHint() {
      if (finished || paused || hintUsed) return;
      const confirmedSpots = new Set();
      rows.forEach((r) => {
        r.evals.forEach((st, i) => { if (st === "exact") confirmedSpots.add(i); });
      });
      const openSpots = [0, 1, 2, 3, 4].filter((i) => !confirmedSpots.has(i));
      const spot = openSpots.length ? openSpots[Math.floor(Math.random() * openSpots.length)] : 0;
      hintUsed = true;
      if (hintBtn) {
        hintBtn.disabled = true;
        hintBtn.textContent = `Spot ${spot + 1}: ${target[spot]}`;
      }
      upgradeKey(target[spot], "present");
      setNote(`HINT: Position ${spot + 1} is "${target[spot]}"`, false);
      global.ArcadeSound.ui();
      paintBoard();
    }

    function onKeyDown(e) {
      if (finished || paused || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Enter") { e.preventDefault(); pressKey("ENTER"); }
      else if (e.key === "Backspace") { e.preventDefault(); pressKey("BACK"); }
      else if (/^[a-zA-Z]$/.test(e.key)) { pressKey(e.key.toUpperCase()); }
    }

    function start() {
      clearTimers();
      rows = [];
      activeRow = 0;
      activeGuess = [];
      triedWords = new Set();
      keyStates = {};
      hintUsed = false;
      finished = false;
      paused = false;
      cellGrid = [];
      keyBtns = {};
      container.innerHTML = "";

      ctx.initStats([
        { key: "lives", label: "Shields", value: `${cfg.maxMisses}/${cfg.maxMisses}` },
        { key: "len", label: "Word", value: "5 Letters" },
      ]);

      const topStrip = document.createElement("div");
      topStrip.className = "ingame-bar";

      const gaugeWrap = document.createElement("div");
      gaugeWrap.className = "vault-gauge";
      gaugeWrap.innerHTML = `
        <svg viewBox="0 0 64 32" width="54" height="28" aria-hidden="true">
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
      hintBtn.textContent = "💡 Hint";
      hintBtn.addEventListener("click", useLetterHint);

      topStrip.appendChild(gaugeWrap);
      topStrip.appendChild(statusEl);
      topStrip.appendChild(hintBtn);
      container.appendChild(topStrip);

      gridWrap = document.createElement("div");
      gridWrap.className = "wv-grid";
      for (let r = 0; r < cfg.maxMisses; r++) {
        const rowEl = document.createElement("div");
        rowEl.className = "wv-row";
        const rowCells = [];
        for (let c = 0; c < 5; c++) {
          const cell = document.createElement("div");
          cell.className = "wv-cell";
          rowCells.push(cell);
          rowEl.appendChild(cell);
        }
        cellGrid.push(rowCells);
        gridWrap.appendChild(rowEl);
      }
      container.appendChild(gridWrap);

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
      container.appendChild(kb);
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
