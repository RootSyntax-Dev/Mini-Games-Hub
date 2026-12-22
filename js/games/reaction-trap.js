(function (global) {
  "use strict";

  const COLORS = [
    { name: "RED", hex: "#ef4444" },
    { name: "GREEN", hex: "#22c55e" },
    { name: "BLUE", hex: "#38bdf8" },
    { name: "YELLOW", hex: "#eab308" },
  ];

  const QUIPS = ["Sharp!", "Quick eyes!", "Don't blink!", "Too smooth!", "Clean!"];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goal = Math.min(24, 6 + Math.floor(idx * 0.36));
    const roundMs = Math.max(1450, 3400 - idx * 38);
    const mixedRule = level >= 20;
    return {
      level,
      goal,
      roundMs,
      mixedRule,
      objective: mixedRule
        ? `Trick Mode! Follow INK COLOR vs WORD MEANING (${goal} streak).`
        : `Click the INK COLOR (ignore the word text!) for ${goal} rounds.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let cleared = 0;
    let currentPrompt = null;
    let lastCardKey = "";
    let fuseRaf = null;
    let fuseStart = 0;
    let pausedRemainingMs = null;
    let running = true;
    let paused = false;
    let inputLocked = false;
    let lockTimer = null;
    let ruleEl = null;
    let wordEl = null;
    let quipEl = null;
    let fuseFill = null;

    function stopFuse() {
      running = false;
      if (fuseRaf !== null) { global.cancelAnimationFrame(fuseRaf); fuseRaf = null; }
      if (lockTimer !== null) { clearTimeout(lockTimer); lockTimer = null; }
    }

    function nextCard() {
      if (!running) return;
      let wordIdx, inkIdx, askWord, key;
      for (let t = 0; t < 6; t++) {
        wordIdx = Math.floor(Math.random() * COLORS.length);
        inkIdx = Math.floor(Math.random() * COLORS.length);
        if (Math.random() < 0.8 && inkIdx === wordIdx) {
          inkIdx = (inkIdx + 1 + Math.floor(Math.random() * 3)) % COLORS.length;
        }
        askWord = cfg.mixedRule ? Math.random() < 0.45 : false;
        key = `${wordIdx}:${inkIdx}:${askWord ? 1 : 0}`;
        if (key !== lastCardKey) break;
      }
      lastCardKey = key;
      currentPrompt = {
        wordIdx,
        inkIdx,
        askWord,
        expectedIdx: askWord ? wordIdx : inkIdx,
      };

      ruleEl.textContent = askWord ? "TAP THE WORD MEANING!" : "TAP THE INK COLOR!";
      ruleEl.className = `phase-pill ${askWord ? "phase-watch" : "phase-go"}`;
      wordEl.textContent = COLORS[wordIdx].name;
      wordEl.style.color = COLORS[inkIdx].hex;
      fuseStart = Date.now();
      if (fuseFill) fuseFill.style.width = "100%";
    }

    function pickColor(idx) {
      if (!running || paused || inputLocked || !currentPrompt) return;
      inputLocked = true;
      lockTimer = setTimeout(() => { inputLocked = false; lockTimer = null; }, 95);

      if (idx === currentPrompt.expectedIdx) {
        cleared += 1;
        global.ArcadeSound.score();
        ctx.updateStat("streak", `${cleared}/${cfg.goal}`);
        quipEl.textContent = QUIPS[cleared % QUIPS.length];
        if (cleared >= cfg.goal) {
          stopFuse();
          ctx.onWin({ stars: 3, summary: `Beat ${cfg.goal} color traps without blinking` });
        } else {
          nextCard();
        }
      } else {
        stopFuse();
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Fell for the trap at ${cleared}/${cfg.goal}` });
      }
    }

    function tickFuse() {
      if (!running || paused) return;
      const elapsed = Date.now() - fuseStart;
      const pct = Math.max(0, 100 - (elapsed / cfg.roundMs) * 100);
      if (fuseFill) fuseFill.style.width = `${pct}%`;
      if (elapsed >= cfg.roundMs) {
        stopFuse();
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Timed out at ${cleared}/${cfg.goal}` });
        return;
      }
      fuseRaf = global.requestAnimationFrame(tickFuse);
    }

    function start() {
      stopFuse();
      cleared = 0;
      lastCardKey = "";
      running = true;
      paused = false;
      pausedRemainingMs = null;
      inputLocked = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "streak", label: "Cleared", value: `0/${cfg.goal}` },
        { key: "speed", label: "Fuse", value: `${(cfg.roundMs / 1000).toFixed(1)}s` },
      ]);

      const wrap = document.createElement("div");
      wrap.className = "rt-wrap";

      ruleEl = document.createElement("div");
      ruleEl.className = "phase-pill phase-go";
      wrap.appendChild(ruleEl);

      const card = document.createElement("div");
      card.className = "rt-card";
      wordEl = document.createElement("div");
      wordEl.className = "rt-word";
      card.appendChild(wordEl);

      const fuseTrack = document.createElement("div");
      fuseTrack.className = "mini-track";
      fuseTrack.style.width = "100%";
      fuseFill = document.createElement("div");
      fuseFill.className = "mini-fill";
      fuseTrack.appendChild(fuseFill);
      card.appendChild(fuseTrack);
      wrap.appendChild(card);

      quipEl = document.createElement("div");
      quipEl.className = "view-sub";
      quipEl.textContent = "Read the rule — ignore what your brain guesses!";
      wrap.appendChild(quipEl);

      const btnGrid = document.createElement("div");
      btnGrid.className = "rt-buttons";
      COLORS.forEach((c, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rt-btn";
        btn.style.background = c.hex;
        btn.textContent = c.name;
        btn.addEventListener("pointerdown", () => pickColor(idx));
        btnGrid.appendChild(btn);
      });
      wrap.appendChild(btnGrid);
      container.appendChild(wrap);

      nextCard();
      if (typeof global.requestAnimationFrame === "function") {
        fuseRaf = global.requestAnimationFrame(tickFuse);
      }
    }

    function pause() {
      if (!running || paused) return;
      paused = true;
      pausedRemainingMs = Math.max(0, cfg.roundMs - (Date.now() - fuseStart));
      if (fuseRaf !== null) { global.cancelAnimationFrame(fuseRaf); fuseRaf = null; }
    }

    function resume() {
      if (!running || !paused) return;
      paused = false;
      fuseStart = Date.now() - (cfg.roundMs - (pausedRemainingMs || cfg.roundMs));
      if (typeof global.requestAnimationFrame === "function") {
        fuseRaf = global.requestAnimationFrame(tickFuse);
      }
    }

    function onKeyDown(e) {
      if (!running || paused) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        e.preventDefault();
        pickColor(n - 1);
      }
    }

    global.addEventListener("keydown", onKeyDown);
    start();
    return {
      restart: start,
      pause,
      resume,
      unmount: () => {
        stopFuse();
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "reaction-trap",
    title: "Color Trap",
    category: "Brain Twist",
    group: "memory",
    cover: "assets/covers/reaction-trap.svg",
    summary: "50 Stroop brain-trick stages scaling fuse speed and rule twists.",
    levels: LEVELS,
    mount,
  });
})(window);
