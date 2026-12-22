(function (global) {
  "use strict";

  const PALETTE = ["#e11d48", "#38bdf8", "#22c55e", "#eab308", "#a855f7", "#f97316", "#ec4899"];
  const CAP = 4;

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeTubes(cfg) {
    const rand = rngFor(cfg.level * 4099 + cfg.colors * 29);
    const pool = [];
    for (let c = 0; c < cfg.colors; c++) {
      for (let k = 0; k < CAP; k++) pool.push(c);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes = Array.from({ length: cfg.colors }, (_, t) => pool.slice(t * CAP, (t + 1) * CAP));
    tubes.push([], []);
    // Ensure not already trivially solved
    if (tubes.every((t) => t.length === 0 || (t.length === CAP && t.every((x) => x === t[0])))) {
      [tubes[0][3], tubes[1][3]] = [tubes[1][3], tubes[0][3]];
    }
    return tubes;
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const colors = Math.min(7, 3 + Math.floor(idx / 9));
    return {
      level,
      colors,
      objective: `Sort ${colors} glowing liquid colors so every non-empty tube holds 4 matching units.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let tubes = [];
    let selected = -1;
    let history = [];
    let moves = 0;
    let finished = false;
    let paused = false;
    let wrap = null;
    let undoBtn = null;

    function isTubePure(t) {
      return t.length === CAP && t.every((x) => x === t[0]);
    }

    function paint() {
      const pureCount = tubes.filter(isTubePure).length;
      wrap.innerHTML = "";
      tubes.forEach((t, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `ws-tube${selected === idx ? " selected" : ""}${isTubePure(t) ? " pure" : ""}`;
        for (let slot = CAP - 1; slot >= 0; slot--) {
          const seg = document.createElement("div");
          seg.className = "ws-seg";
          if (slot < t.length) seg.style.background = PALETTE[t[slot]];
          btn.appendChild(seg);
        }
        btn.addEventListener("click", () => handleTap(idx));
        wrap.appendChild(btn);
      });
      ctx.updateStat("pure", `${pureCount}/${cfg.colors}`);
      ctx.updateStat("moves", String(moves));
      if (undoBtn) undoBtn.disabled = !history.length || finished;
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(pureCount / cfg.colors, `${pureCount} / ${cfg.colors} Pure Tubes`);
      }
      if (!finished && pureCount === cfg.colors) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: moves <= cfg.colors * 5 ? 3 : 2, summary: `Sorted ${cfg.colors} tubes in ${moves} pours` });
      }
    }

    function handleTap(idx) {
      if (finished || paused) return;
      if (selected === -1) {
        if (tubes[idx].length === 0) return;
        selected = idx;
        global.ArcadeSound.ui();
        paint();
        return;
      }
      if (selected === idx) {
        selected = -1;
        paint();
        return;
      }
      const src = tubes[selected];
      const dst = tubes[idx];
      const topCol = src[src.length - 1];
      const canPour = dst.length < CAP && (dst.length === 0 || dst[dst.length - 1] === topCol);
      if (!canPour) {
        selected = -1;
        global.ArcadeSound.oops();
        paint();
        return;
      }
      history.push({ tubes: tubes.map((t) => t.slice()), moves });
      if (history.length > 35) history.shift();
      while (src.length && src[src.length - 1] === topCol && dst.length < CAP) {
        dst.push(src.pop());
      }
      moves += 1;
      selected = -1;
      global.ArcadeSound.slide();
      paint();
    }

    function start() {
      tubes = makeTubes(cfg);
      selected = -1;
      history = [];
      moves = 0;
      finished = false;
      paused = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "pure", label: "Pure", value: `0/${cfg.colors}` },
        { key: "moves", label: "Pours", value: "0" },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "btn btn-ghost btn-sm";
      undoBtn.textContent = "↶ Undo Pour";
      undoBtn.addEventListener("click", () => {
        if (!history.length || finished || paused) return;
        const prev = history.pop();
        tubes = prev.tubes;
        moves = prev.moves;
        selected = -1;
        global.ArcadeSound.ui();
        paint();
      });
      bar.appendChild(undoBtn);
      container.appendChild(bar);

      wrap = document.createElement("div");
      wrap.className = "ws-rack";
      container.appendChild(wrap);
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
    id: "water-sort",
    title: "Color Tube Sort",
    category: "Sorting Logic",
    group: "puzzle",
    cover: "assets/covers/water-sort.svg",
    summary: "Pour glowing liquids between glass tubes until every color sits pure.",
    levels: LEVELS,
    mount,
  });
})(window);
