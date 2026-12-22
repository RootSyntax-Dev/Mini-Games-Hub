(function (global) {
  "use strict";

  // Bitmask directions: 1=Up, 2=Right, 4=Down, 8=Left
  const DIRS = [
    { bit: 1, dr: -1, dc: 0, opp: 4 },
    { bit: 2, dr: 0, dc: 1, opp: 8 },
    { bit: 4, dr: 1, dc: 0, opp: 1 },
    { bit: 8, dr: 0, dc: -1, opp: 2 },
  ];

  function rotateMask(mask, times) {
    let m = mask;
    for (let i = 0; i < (times % 4); i++) {
      let next = 0;
      if (m & 1) next |= 2;
      if (m & 2) next |= 4;
      if (m & 4) next |= 8;
      if (m & 8) next |= 1;
      m = next;
    }
    return m;
  }

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generatePipeBoard(cfg) {
    const rand = rngFor(cfg.level * 6131 + cfg.size * 19);
    const n = cfg.size;
    // Build guaranteed connected winding path from (0,0) to (n-1,n-1)
    const path = [[0, 0]];
    let r = 0, c = 0;
    while (r < n - 1 || c < n - 1) {
      if (r === n - 1) c += 1;
      else if (c === n - 1) r += 1;
      else if (rand() < 0.52) c += 1;
      else r += 1;
      path.push([r, c]);
    }
    const sol = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < path.length; i++) {
      const [cr, cc] = path[i];
      if (i > 0) {
        const [pr, pc] = path[i - 1];
        const d = DIRS.find((x) => pr + x.dr === cr && pc + x.dc === cc);
        if (d) { sol[pr][pc] |= d.bit; sol[cr][cc] |= d.opp; }
      }
    }
    // Add decorative decoy arms so board looks full
    for (let rr = 0; rr < n; rr++) {
      for (let cc = 0; cc < n; cc++) {
        if (sol[rr][cc] === 0) sol[rr][cc] = rand() < 0.5 ? 5 : 3;
      }
    }
    // Scramble rotations on interior cells
    const cur = sol.map((row, rr) => row.map((m, cc) => {
      if ((rr === 0 && cc === 0) || (rr === n - 1 && cc === n - 1)) return m;
      const rot = 1 + Math.floor(rand() * 3);
      return rotateMask(m, rot);
    }));
    return { cur, pathLen: path.length };
  }

  function svgForMask(mask, powered, isSrc, isSink) {
    const stroke = powered ? (isSink ? "#22c55e" : "#38bdf8") : "#475569";
    const lines = [];
    if (mask & 1) lines.push(`<line x1="25" y1="25" x2="25" y2="0" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>`);
    if (mask & 2) lines.push(`<line x1="25" y1="25" x2="50" y2="25" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>`);
    if (mask & 4) lines.push(`<line x1="25" y1="25" x2="25" y2="50" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>`);
    if (mask & 8) lines.push(`<line x1="25" y1="25" x2="0" y2="25" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>`);
    const nodeCol = isSrc ? "#e11d48" : isSink ? (powered ? "#22c55e" : "#facc15") : stroke;
    const nodeR = isSrc || isSink ? 10 : 5;
    return `<svg viewBox="0 0 50 50" width="100%" height="100%">${lines.join("")}<circle cx="25" cy="25" r="${nodeR}" fill="${nodeCol}"/></svg>`;
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 32 ? 6 : level > 14 ? 5 : 4;
    const par = size * 3 + 4;
    return {
      level,
      size,
      par,
      objective: `Rotate conduit pipes to connect the crimson Source to the Reactor Core (${size}x${size}).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let grid = [];
    let moves = 0;
    let finished = false;
    let paused = false;
    let cellEls = [];

    function computePowered() {
      const n = cfg.size;
      const pow = new Set(["0,0"]);
      const q = [[0, 0]];
      while (q.length) {
        const [r, c] = q.shift();
        const m = grid[r][c];
        DIRS.forEach((d) => {
          if (!(m & d.bit)) return;
          const nr = r + d.dr, nc = c + d.dc;
          if (nr < 0 || nr >= n || nc < 0 || nc >= n) return;
          if (!(grid[nr][nc] & d.opp)) return;
          const k = `${nr},${nc}`;
          if (!pow.has(k)) { pow.add(k); q.push([nr, nc]); }
        });
      }
      return pow;
    }

    function paint() {
      const n = cfg.size;
      const pow = computePowered();
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const isSrc = r === 0 && c === 0;
          const isSink = r === n - 1 && c === n - 1;
          const lit = pow.has(`${r},${c}`);
          const el = cellEls[r * n + c];
          el.innerHTML = svgForMask(grid[r][c], lit, isSrc, isSink);
          el.classList.toggle("lit", lit);
        }
      }
      ctx.updateStat("moves", String(moves));
      ctx.updateStat("flow", `${pow.size} Nodes`);
      if (typeof ctx.updateProgress === "function") {
        const won = pow.has(`${n - 1},${n - 1}`);
        ctx.updateProgress(won ? 1 : Math.min(0.9, pow.size / (n * 2)), `${pow.size} Nodes Lit`);
      }
      if (!finished && pow.has(`${n - 1},${n - 1}`)) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: moves <= cfg.par ? 3 : 2, summary: `Powered reactor in ${moves} rotations` });
      }
    }

    function start() {
      const gen = generatePipeBoard(cfg);
      grid = gen.cur;
      moves = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "moves", label: "Turns", value: "0" },
        { key: "flow", label: "Flow", value: "1 Node" },
      ]);

      const board = document.createElement("div");
      board.className = "sp-board";
      board.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;
      board.style.gap = "4px";
      for (let r = 0; r < cfg.size; r++) {
        for (let c = 0; c < cfg.size; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pipe-cell";
          const locked = (r === 0 && c === 0) || (r === cfg.size - 1 && c === cfg.size - 1);
          btn.addEventListener("click", () => {
            if (finished || paused || locked) return;
            grid[r][c] = rotateMask(grid[r][c], 1);
            moves += 1;
            global.ArcadeSound.click();
            paint();
          });
          cellEls.push(btn);
          board.appendChild(btn);
        }
      }
      container.appendChild(board);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        board.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 46, 350)))}px`;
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
    id: "pipe-flow",
    title: "Pipe Flow Connect",
    category: "Circuit Puzzle",
    group: "puzzle",
    cover: "assets/covers/pipe-flow.svg",
    summary: "Rotate conduit bends and tees to power every reactor core in sequence.",
    levels: LEVELS,
    mount,
  });
})(window);
