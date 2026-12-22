(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const numbers = Math.min(11, 4 + Math.floor(idx / 7));
    const rounds = Math.min(4, 2 + Math.floor(idx / 18));
    return {
      level,
      numbers,
      rounds,
      objective: `Memorize scattered numbers 1–${numbers}, then tap them in ascending order (${rounds} rounds).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let round = 1;
    let nextNum = 1;
    let hiddenMode = false;
    let spots = new Map();
    let finished = false;
    let paused = false;
    let cellEls = [];
    let statusEl = null;

    function setupRound() {
      nextNum = 1;
      hiddenMode = false;
      spots = new Map();
      const indices = Array.from({ length: 20 }, (_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      for (let n = 1; n <= cfg.numbers; n++) {
        spots.set(indices[n - 1], n);
      }
      if (statusEl) { statusEl.textContent = `ROUND ${round}/${cfg.rounds} — MEMORIZE & TAP 1`; statusEl.className = "phase-pill phase-go"; }
      paint();
    }

    function paint() {
      for (let i = 0; i < 20; i++) {
        const el = cellEls[i];
        const num = spots.get(i);
        if (!num || num < nextNum) {
          el.className = "cm-chimp empty";
          el.textContent = "";
          el.disabled = true;
        } else {
          el.disabled = false;
          el.className = `cm-chimp${hiddenMode ? " masked" : ""}`;
          el.textContent = hiddenMode ? "" : String(num);
        }
      }
      ctx.updateStat("round", `${round}/${cfg.rounds}`);
      ctx.updateStat("next", String(nextNum));
      if (typeof ctx.updateProgress === "function") {
        const totalSteps = cfg.rounds * cfg.numbers;
        const doneSteps = (round - 1) * cfg.numbers + (nextNum - 1);
        ctx.updateProgress(doneSteps / totalSteps, `Round ${round}/${cfg.rounds} · Next #${nextNum}`);
      }
    }

    function tapSlot(idx) {
      if (finished || paused) return;
      const num = spots.get(idx);
      if (!num || num < nextNum) return;
      if (num === nextNum) {
        if (nextNum === 1) hiddenMode = true;
        nextNum += 1;
        global.ArcadeSound.score();
        if (nextNum > cfg.numbers) {
          if (round >= cfg.rounds) {
            finished = true;
            global.ArcadeSound.match();
            paint();
            ctx.onWin({ stars: 3, summary: `Cleared ${cfg.rounds} rounds of ${cfg.numbers} numbers!` });
            return;
          }
          round += 1;
          setupRound();
          return;
        }
        paint();
      } else {
        finished = true;
        hiddenMode = false;
        paint();
        global.ArcadeSound.boom();
        ctx.onFail({ summary: `Tapped ${num} instead of ${nextNum}` });
      }
    }

    function start() {
      round = 1;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "round", label: "Round", value: `1/${cfg.rounds}` },
        { key: "next", label: "Next", value: "1" },
      ]);

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      container.appendChild(statusEl);

      const grid = document.createElement("div");
      grid.className = "sp-board";
      grid.style.gridTemplateColumns = "repeat(4, 1fr)";
      grid.style.aspectRatio = "4 / 5";
      grid.style.gap = "6px";
      for (let i = 0; i < 20; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cm-chimp";
        btn.addEventListener("click", () => tapSlot(i));
        cellEls.push(btn);
        grid.appendChild(btn);
      }
      container.appendChild(grid);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        grid.style.width = `${Math.floor(Math.max(200, Math.min(vp.width, (vp.height - 60) * 0.8, 300)))}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      setupRound();
    }

    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: () => {},
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "chimp-memory",
    title: "Chimp Number Memory",
    category: "Visual Memory",
    group: "memory",
    cover: "assets/covers/chimp-memory.svg",
    summary: "Memorize scattered 1..N number positions in a flash, then tap in order.",
    levels: LEVELS,
    mount,
  });
})(window);
