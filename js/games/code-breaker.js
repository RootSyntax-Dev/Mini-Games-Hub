(function (global) {
  "use strict";

  const PALETTE = [
    { name: "Rose", hex: "#f43f5e" },
    { name: "Amber", hex: "#f59e0b" },
    { name: "Emerald", hex: "#10b981" },
    { name: "Cyan", hex: "#38bdf8" },
    { name: "Violet", hex: "#8b5cf6" },
    { name: "Slate", hex: "#cbd5e1" },
  ];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let slots = 3, colors = 4, maxTries = 9;
    const allowRepeats = level >= 15;
    if (level > 32) { slots = 4; colors = 6; maxTries = Math.max(6, 9 - Math.floor((level - 33) / 6)); }
    else if (level > 14) { slots = 4; colors = 5; maxTries = Math.max(7, 10 - Math.floor((level - 15) / 6)); }
    else { slots = 3; colors = level > 7 ? 5 : 4; maxTries = 8; }
    return {
      level,
      slots,
      colors,
      maxTries,
      allowRepeats,
      objective: `Crack the ${slots}-peg secret code (${colors} colors, ${allowRepeats ? "repeats allowed" : "unique colors"}, ${maxTries} tries).`,
    };
  });

  function scoreGuess(secret, guess) {
    let exact = 0;
    let near = 0;
    const remSecret = [];
    const remGuess = [];
    for (let i = 0; i < secret.length; i++) {
      if (guess[i] === secret[i]) exact += 1;
      else { remSecret.push(secret[i]); remGuess.push(guess[i]); }
    }
    for (const val of remGuess) {
      const idx = remSecret.indexOf(val);
      if (idx !== -1) { near += 1; remSecret.splice(idx, 1); }
    }
    return { exact, near };
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let secret = [];
    let currentGuess = [];
    let selectedSlot = 0;
    let attempts = 0;
    let finished = false;
    let paused = false;
    let guessPegEls = [];
    let historyBox = null;

    function paintCurrentGuess() {
      currentGuess.forEach((colorIdx, i) => {
        const el = guessPegEls[i];
        el.style.background = PALETTE[colorIdx].hex;
        el.title = PALETTE[colorIdx].name;
        el.classList.toggle("selected-slot", i === selectedSlot && !finished);
      });
    }

    function submitGuess() {
      if (finished || paused) return;
      attempts += 1;
      ctx.updateStat("tries", `${attempts}/${cfg.maxTries}`);
      const { exact, near } = scoreGuess(secret, currentGuess);

      const row = document.createElement("div");
      row.className = "cb-row";

      const pegs = document.createElement("div");
      pegs.className = "cb-pegs";
      currentGuess.forEach((cIdx) => {
        const dot = document.createElement("span");
        dot.className = "cb-peg";
        dot.style.background = PALETTE[cIdx].hex;
        dot.style.cursor = "default";
        pegs.appendChild(dot);
      });

      const fb = document.createElement("div");
      fb.className = "cb-feedback";
      fb.title = `${exact} exact, ${near} misplaced`;
      for (let i = 0; i < exact; i++) {
        const c = document.createElement("span"); c.className = "cb-clue exact"; fb.appendChild(c);
      }
      for (let i = 0; i < near; i++) {
        const c = document.createElement("span"); c.className = "cb-clue near"; fb.appendChild(c);
      }
      for (let i = exact + near; i < cfg.slots; i++) {
        const c = document.createElement("span"); c.className = "cb-clue"; fb.appendChild(c);
      }

      const emptyMsg = historyBox.querySelector(".cb-empty");
      if (emptyMsg && emptyMsg.parentNode) emptyMsg.parentNode.removeChild(emptyMsg);
      row.appendChild(pegs);
      row.appendChild(fb);
      historyBox.appendChild(row);
      historyBox.scrollTop = historyBox.scrollHeight;

      if (exact === cfg.slots) {
        finished = true;
        paintCurrentGuess();
        const stars = attempts <= Math.ceil(cfg.maxTries * 0.5) ? 3 : attempts <= cfg.maxTries - 1 ? 2 : 1;
        ctx.onWin({ stars, summary: `Cracked in ${attempts} attempt${attempts === 1 ? "" : "s"}` });
      } else if (attempts >= cfg.maxTries) {
        finished = true;
        paintCurrentGuess();
        const revRow = document.createElement("div");
        revRow.className = "cb-row";
        revRow.innerHTML = `<span class="view-sub">Secret Code:</span>`;
        const ansPegs = document.createElement("div");
        ansPegs.className = "cb-pegs";
        secret.forEach((cIdx) => {
          const d = document.createElement("span");
          d.className = "cb-peg";
          d.style.background = PALETTE[cIdx].hex;
          d.style.cursor = "default";
          ansPegs.appendChild(d);
        });
        revRow.appendChild(ansPegs);
        historyBox.appendChild(revRow);
        ctx.onFail({ summary: `Out of attempts (${cfg.maxTries} tries)` });
      } else {
        global.ArcadeSound.click();
      }
    }

    function start() {
      if (cfg.allowRepeats) {
        secret = Array.from({ length: cfg.slots }, () => Math.floor(Math.random() * cfg.colors));
      } else {
        const pool = Array.from({ length: cfg.colors }, (_, i) => i);
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        secret = pool.slice(0, cfg.slots);
      }
      currentGuess = Array(cfg.slots).fill(0);
      selectedSlot = 0;
      attempts = 0;
      finished = false;
      paused = false;
      guessPegEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "tries", label: "Tries", value: `0/${cfg.maxTries}` },
        { key: "colors", label: "Mode", value: cfg.allowRepeats ? `${cfg.colors}·Repeat` : `${cfg.colors}·Unique` },
      ]);

      const wrap = document.createElement("div");
      wrap.className = "cb-wrap";

      const legend = document.createElement("div");
      legend.className = "view-sub";
      legend.style.textAlign = "center";
      legend.textContent = `Green = Exact spot • Amber = Wrong spot • ${cfg.allowRepeats ? "Colors may repeat" : "Unique colors only"}`;
      wrap.appendChild(legend);

      historyBox = document.createElement("div");
      historyBox.className = "cb-history";
      const placeholder = document.createElement("div");
      placeholder.className = "cb-empty view-sub";
      placeholder.textContent = "Tap any slot above or pick colors below, then press Submit.";
      historyBox.appendChild(placeholder);
      wrap.appendChild(historyBox);

      const inputBar = document.createElement("div");
      inputBar.className = "cb-input-bar";

      const pegsBox = document.createElement("div");
      pegsBox.className = "cb-pegs";
      for (let i = 0; i < cfg.slots; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cb-peg";
        btn.addEventListener("click", () => {
          if (finished || paused) return;
          selectedSlot = i;
          global.ArcadeSound.ui();
          paintCurrentGuess();
        });
        guessPegEls.push(btn);
        pegsBox.appendChild(btn);
      }

      const submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "btn btn-primary btn-sm";
      submitBtn.textContent = "Submit";
      submitBtn.addEventListener("click", submitGuess);

      inputBar.appendChild(pegsBox);
      inputBar.appendChild(submitBtn);
      wrap.appendChild(inputBar);

      const palRow = document.createElement("div");
      palRow.className = "cb-palette";
      PALETTE.slice(0, cfg.colors).forEach((col, cIdx) => {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = "cb-peg";
        sw.style.background = col.hex;
        sw.title = `Set slot to ${col.name}`;
        sw.addEventListener("click", () => {
          if (finished || paused) return;
          currentGuess[selectedSlot] = cIdx;
          selectedSlot = (selectedSlot + 1) % cfg.slots;
          global.ArcadeSound.click();
          paintCurrentGuess();
        });
        palRow.appendChild(sw);
      });
      wrap.appendChild(palRow);

      container.appendChild(wrap);

      const fitWrap = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 360, height: 460 };
        if (historyBox) {
          historyBox.style.maxHeight = `${Math.max(100, Math.min(250, vp.height - 155))}px`;
        }
      };
      fitWrap();
      if (typeof ctx.onResize === "function") ctx.onResize(fitWrap);
      paintCurrentGuess();
    }

    function onKeyDown(e) {
      if (finished || paused) return;
      const n = Number(e.key);
      if (n >= 1 && n <= cfg.colors) {
        e.preventDefault();
        currentGuess[selectedSlot] = n - 1;
        selectedSlot = (selectedSlot + 1) % cfg.slots;
        global.ArcadeSound.click();
        paintCurrentGuess();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectedSlot = (selectedSlot + cfg.slots - 1) % cfg.slots;
        paintCurrentGuess();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        selectedSlot = (selectedSlot + 1) % cfg.slots;
        paintCurrentGuess();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        selectedSlot = (selectedSlot + cfg.slots - 1) % cfg.slots;
        currentGuess[selectedSlot] = 0;
        global.ArcadeSound.ui();
        paintCurrentGuess();
      } else if (e.key === "Enter" && attempts < cfg.maxTries) {
        e.preventDefault();
        submitGuess();
      }
    }

    global.addEventListener("keydown", onKeyDown);
    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: () => global.removeEventListener("keydown", onKeyDown),
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "code-breaker",
    title: "Code Breaker",
    category: "Deduction",
    group: "logic",
    cover: "assets/covers/code-breaker.svg",
    summary: "50 cipher tiers with one-click color picking and exact/misplaced feedback pegs.",
    levels: LEVELS,
    mount,
  });
})(window);
