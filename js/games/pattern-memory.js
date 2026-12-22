(function (global) {
  "use strict";

  const COLORS = ["emerald", "rose", "amber", "indigo", "cyan", "violet"];
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const padCount = level >= 38 ? 6 : level >= 24 ? 5 : 4;
    const targetRounds = Math.min(14, 5 + Math.floor(idx / 5));
    const baseDelay = Math.max(230, 580 - idx * 7);
    return {
      level,
      padCount,
      targetRounds,
      baseDelay,
      objective: `Repeat ${targetRounds} glowing ${padCount}-pad sequences accurately.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const activeColors = COLORS.slice(0, cfg.padCount);
    let sequence = [];
    let round = 0;
    let cursor = 0;
    let locked = true;
    let paused = false;
    let playbackQueue = [];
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

    function stepPlayback() {
      if (paused || !playbackQueue.length) return;
      const item = playbackQueue.shift();
      if (item.type === "flash") {
        flash(item.color, item.idx, item.litMs);
        schedule(stepPlayback, item.stepMs);
      } else if (item.type === "unlock") {
        locked = false;
        setPhase(`YOUR TURN (0/${sequence.length})`, "go");
      }
    }

    function runRound() {
      locked = true;
      cursor = 0;
      round += 1;
      sequence.push(activeColors[Math.floor(Math.random() * activeColors.length)]);
      ctx.updateStat("round", `${round}/${cfg.targetRounds}`);
      setPhase(`WATCH ROUND ${round}`, "watch");

      const stepMs = Math.max(200, cfg.baseDelay - round * 10);
      const litMs = Math.max(125, stepMs - 90);
      playbackQueue = sequence.map((color) => ({
        type: "flash",
        color,
        idx: activeColors.indexOf(color),
        litMs,
        stepMs,
      }));
      playbackQueue.push({ type: "unlock" });
      schedule(stepPlayback, 340);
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
        if (typeof ctx.updateProgress === "function") {
          ctx.updateProgress(round / cfg.targetRounds, `Round ${round} / ${cfg.targetRounds}`);
        }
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
      playbackQueue = [];
      round = 0;
      cursor = 0;
      locked = true;
      paused = false;
      padMap = {};
      container.innerHTML = "";

      ctx.initStats([
        { key: "round", label: "Round", value: `0/${cfg.targetRounds}` },
        { key: "goal", label: "Pads", value: String(cfg.padCount) },
      ]);

      statusBadge = document.createElement("div");
      statusBadge.className = "phase-pill";
      statusBadge.textContent = "PRESS START";
      container.appendChild(statusBadge);

      const grid = document.createElement("div");
      grid.className = `pm-grid${cfg.padCount > 4 ? " pm-grid-wide" : ""}`;
      activeColors.forEach((color, idx) => {
        const pad = document.createElement("button");
        pad.type = "button";
        pad.className = "pm-pad";
        pad.dataset.color = color;
        pad.setAttribute("aria-label", `${color} pad ${idx + 1}`);
        pad.addEventListener("pointerdown", () => handlePad(color, idx));
        padMap[color] = pad;
        grid.appendChild(pad);
      });
      container.appendChild(grid);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 320, height: 420 };
        const maxW = cfg.padCount > 4 ? 420 : 340;
        const side = Math.max(180, Math.min(vp.width, vp.height - 92, maxW));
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

    function onKeyDown(e) {
      if (paused || locked) return;
      const n = Number(e.key);
      if (n >= 1 && n <= cfg.padCount) {
        e.preventDefault();
        handlePad(activeColors[n - 1], n - 1);
      }
    }

    global.addEventListener("keydown", onKeyDown);
    start();
    return {
      restart: start,
      pause: () => {
        paused = true;
        clearTimers();
        Object.values(padMap).forEach((el) => el.classList.remove("lit"));
      },
      resume: () => {
        paused = false;
        if (playbackQueue.length) schedule(stepPlayback, 260);
      },
      unmount: () => {
        clearTimers();
        global.removeEventListener("keydown", onKeyDown);
      },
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
