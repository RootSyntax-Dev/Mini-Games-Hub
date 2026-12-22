(function (global) {
  "use strict";

  const COLORS = ["emerald", "rose", "amber", "indigo"];
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const targetRounds = Math.min(12, 3 + Math.floor(idx / 5));
    const baseDelay = Math.max(240, 580 - idx * 7);
    return {
      level,
      targetRounds,
      baseDelay,
      objective: `Repeat ${targetRounds} glowing musical sequences accurately.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let sequence = [];
    let round = 0;
    let cursor = 0;
    let locked = true;
    let paused = false;
    const timers = new Set();
    let padMap = {};
    let statusBadge = null;
    let startBtn = null;

    function schedule(fn, ms) {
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

    function setPhase(text, tone) {
      if (!statusBadge) return;
      statusBadge.textContent = text;
      statusBadge.className = `phase-pill phase-${tone}`;
    }

    function flash(color, idx, ms) {
      const el = padMap[color];
      if (!el) return;
      el.classList.add("lit");
      global.ArcadeSound.pad(idx);
      schedule(() => el.classList.remove("lit"), ms);
    }

    function runRound() {
      locked = true;
      cursor = 0;
      round += 1;
      sequence.push(COLORS[Math.floor(Math.random() * COLORS.length)]);
      ctx.updateStat("round", `${round}/${cfg.targetRounds}`);
      setPhase(`WATCH ROUND ${round}`, "watch");

      const stepMs = Math.max(210, cfg.baseDelay - round * 10);
      const litMs = Math.max(130, stepMs - 95);

      sequence.forEach((color, idx) => {
        schedule(() => flash(color, COLORS.indexOf(color), litMs), 360 + idx * stepMs);
      });

      schedule(() => {
        locked = false;
        setPhase(`YOUR TURN (0/${sequence.length})`, "go");
      }, 360 + sequence.length * stepMs + 90);
    }

    function handlePad(color, idx) {
      if (locked || paused) return;
      flash(color, idx, 150);

      if (color !== sequence[cursor]) {
        locked = true;
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Wrong pad on step ${cursor + 1} (Round ${round})` });
        return;
      }

      cursor += 1;
      setPhase(`YOUR TURN (${cursor}/${sequence.length})`, "go");
      if (cursor === sequence.length) {
        locked = true;
        if (round >= cfg.targetRounds) {
          ctx.onWin({ stars: 3, summary: `Memorized all ${cfg.targetRounds} sequences` });
        } else {
          global.ArcadeSound.match();
          setPhase(`ROUND ${round} CLEAR`, "go");
          schedule(runRound, 480);
        }
      }
    }

    function start() {
      clearTimers();
      sequence = [];
      round = 0;
      cursor = 0;
      locked = true;
      paused = false;
      padMap = {};
      container.innerHTML = "";

      ctx.initStats([
        { key: "round", label: "Round", value: `0/${cfg.targetRounds}` },
        { key: "goal", label: "Goal", value: `${cfg.targetRounds} Rds` },
      ]);

      statusBadge = document.createElement("div");
      statusBadge.className = "phase-pill";
      statusBadge.textContent = "PRESS START";
      container.appendChild(statusBadge);

      const grid = document.createElement("div");
      grid.className = "pm-grid";
      COLORS.forEach((color, idx) => {
        const pad = document.createElement("button");
        pad.type = "button";
        pad.className = "pm-pad";
        pad.dataset.color = color;
        pad.setAttribute("aria-label", `${color} pad`);
        pad.addEventListener("pointerdown", () => handlePad(color, idx));
        padMap[color] = pad;
        grid.appendChild(pad);
      });
      container.appendChild(grid);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 320, height: 420 };
        const side = Math.max(180, Math.min(vp.width, vp.height - 88, 340));
        grid.style.width = `${Math.floor(side)}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);

      startBtn = document.createElement("button");
      startBtn.type = "button";
      startBtn.className = "btn btn-primary";
      startBtn.textContent = "Start Sequence";
      startBtn.addEventListener("click", () => {
        startBtn.classList.add("hidden");
        runRound();
      });
      container.appendChild(startBtn);
    }

    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: clearTimers,
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "pattern-memory",
    title: "Pattern Memory",
    category: "Sequence",
    group: "memory",
    cover: "assets/covers/pattern-memory.svg",
    summary: "50 levels scaling up to 12 rapid-fire musical color sequences.",
    levels: LEVELS,
    mount,
  });
})(window);
