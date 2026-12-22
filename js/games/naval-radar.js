(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 25 ? 8 : 7;
    const ships = level > 30 ? [4, 3, 3, 2, 2] : [4, 3, 2, 2];
    const totalSegs = ships.reduce((a, b) => a + b, 0);
    const maxShots = size * size - Math.min(14, 4 + Math.floor(idx / 4));
    return {
      level,
      size,
      ships,
      totalSegs,
      maxShots,
      objective: `Sink all ${ships.length} hidden enemy ships (${totalSegs} targets) within ${maxShots} torpedoes.`,
    };
  });

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function placeFleet(cfg) {
    const rand = rngFor(cfg.level * 2719 + cfg.size * 37);
    const occ = new Set();
    cfg.ships.forEach((len) => {
      for (let t = 0; t < 80; t++) {
        const horiz = rand() < 0.5;
        const r = Math.floor(rand() * (horiz ? cfg.size : cfg.size - len + 1));
        const c = Math.floor(rand() * (horiz ? cfg.size - len + 1 : cfg.size));
        const cells = Array.from({ length: len }, (_, k) => `${horiz ? r : r + k},${horiz ? c + k : c}`);
        if (cells.every((k) => !occ.has(k))) {
          cells.forEach((k) => occ.add(k));
          break;
        }
      }
    });
    return occ;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let fleet = new Set();
    let shots = new Map();
    let hits = 0;
    let totalTarget = 1;
    let finished = false;
    let paused = false;
    let cellEls = [];

    function paint() {
      for (let r = 0; r < cfg.size; r++) {
        for (let c = 0; c < cfg.size; c++) {
          const el = cellEls[r * cfg.size + c];
          const st = shots.get(`${r},${c}`);
          el.className = "nv-cell";
          if (st === "hit") { el.classList.add("hit"); el.textContent = "💥"; }
          else if (st === "miss") { el.classList.add("miss"); el.textContent = "•"; }
          else el.textContent = "";
        }
      }
      ctx.updateStat("hits", `${hits}/${totalTarget}`);
      ctx.updateStat("ammo", String(cfg.maxShots - shots.size));
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(hits / totalTarget, `${hits} / ${totalTarget} Hits`);
      }
    }

    function fire(r, c) {
      if (finished || paused) return;
      const k = `${r},${c}`;
      if (shots.has(k)) return;
      if (fleet.has(k)) {
        shots.set(k, "hit");
        hits += 1;
        global.ArcadeSound.boom();
      } else {
        shots.set(k, "miss");
        global.ArcadeSound.ui();
      }
      paint();
      if (hits >= totalTarget) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: shots.size <= totalTarget * 2.2 ? 3 : 2, summary: `Sunk enemy fleet in ${shots.size} torpedoes!` });
      } else if (shots.size >= cfg.maxShots) {
        finished = true;
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Out of torpedoes (${hits}/${totalTarget} hits)` });
      }
    }

    function start() {
      fleet = placeFleet(cfg);
      totalTarget = fleet.size;
      shots = new Map();
      hits = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "hits", label: "Hits", value: `0/${totalTarget}` },
        { key: "ammo", label: "Ammo", value: String(cfg.maxShots) },
      ]);

      const grid = document.createElement("div");
      grid.className = "sp-board";
      grid.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;
      grid.style.gap = "4px";
      for (let r = 0; r < cfg.size; r++) {
        for (let c = 0; c < cfg.size; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "nv-cell";
          btn.addEventListener("click", () => fire(r, c));
          cellEls.push(btn);
          grid.appendChild(btn);
        }
      }
      container.appendChild(grid);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        grid.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 48, 350)))}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      paint();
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
    id: "naval-radar",
    title: "Naval Radar (Battleship)",
    category: "Board Deduction",
    group: "board",
    cover: "assets/covers/naval-radar.svg",
    summary: "Scan radar grids and sink the hidden enemy fleet within torpedo budget.",
    levels: LEVELS,
    mount,
  });
})(window);
