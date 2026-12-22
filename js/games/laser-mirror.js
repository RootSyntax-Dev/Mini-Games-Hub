(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 30 ? 7 : level > 14 ? 6 : 5;
    const mirrors = Math.min(6, 2 + Math.floor(idx / 9));
    return {
      level,
      size,
      mirrors,
      objective: `Rotate 45° mirrors so the crimson laser hits all target crystals (${size}x${size}).`,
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

  function makeLaserLevel(cfg) {
    const n = cfg.size;
    const rand = rngFor(cfg.level * 7717 + n * 13);
    // Construct guaranteed bounce path: start (0,0) shooting right (dr=0,dc=1)
    const mirrors = [];
    const targets = [];
    let r = 0, c = 0, dr = 0, dc = 1;
    const used = new Set(["0,0"]);

    for (let m = 0; m < cfg.mirrors; m++) {
      const steps = 1 + Math.floor(rand() * Math.max(1, n - 2));
      let nr = r, nc = c;
      let moved = false;
      for (let s = 0; s < steps; s++) {
        const tr = nr + dr, tc = nc + dc;
        if (tr >= 0 && tr < n && tc >= 0 && tc < n && !used.has(`${tr},${tc}`)) {
          nr = tr; nc = tc; moved = true;
        } else break;
      }
      if (!moved) break;
      used.add(`${nr},${nc}`);
      // Pick perpendicular turn that stays inside bounds
      const turnOpts = dr === 0 ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
      const validTurn = turnOpts.find(([tdr, tdc]) => nr + tdr >= 0 && nr + tdr < n && nc + tdc >= 0 && nc + tdc < n) || turnOpts[0];
      const [ndr, ndc] = validTurn;
      // Determine '/' vs '\'
      // '/' maps (0,1)->(-1,0), (-1,0)->(0,1), (0,-1)->(1,0), (1,0)->(0,-1)
      const slashKind = ((dc === 1 && ndr === -1) || (dr === -1 && ndc === 1) || (dc === -1 && ndr === 1) || (dr === 1 && ndc === -1)) ? "/" : "\\";
      mirrors.push({ r: nr, c: nc, kind: rand() < 0.5 ? "/" : "\\", sol: slashKind });
      r = nr; c = nc; dr = ndr; dc = ndc;
    }

    // Place crystal target along final ray
    let tr = r + dr, tc = c + dc;
    while (tr >= 0 && tr < n && tc >= 0 && tc < n) {
      if (!used.has(`${tr},${tc}`)) {
        targets.push([tr, tc]);
        used.add(`${tr},${tc}`);
        break;
      }
      tr += dr; tc += dc;
    }
    if (!targets.length) {
      // Fallback straight target if cornered
      targets.push([0, n - 1]);
    }
    // Scramble at least one mirror away from solution
    if (mirrors.length && mirrors.every((m) => m.kind === m.sol)) {
      mirrors[0].kind = mirrors[0].sol === "/" ? "\\" : "/";
    }
    return { n, mirrors, targets };
  }

  function traceLaser(n, mirrors, targets) {
    const mMap = new Map(mirrors.map((m) => [`${m.r},${m.c}`, m]));
    const tSet = new Set(targets.map(([r, c]) => `${r},${c}`));
    const hitTargets = new Set();
    const beamCells = [];
    let r = 0, c = 0, dr = 0, dc = 1;
    const visited = new Set();

    for (let guard = 0; guard < n * n * 4; guard++) {
      if (r < 0 || r >= n || c < 0 || c >= n) break;
      const stateKey = `${r},${c},${dr},${dc}`;
      if (visited.has(stateKey)) break;
      visited.add(stateKey);
      beamCells.push(`${r},${c}`);

      const posKey = `${r},${c}`;
      if (tSet.has(posKey)) hitTargets.add(posKey);
      const mir = mMap.get(posKey);
      if (mir && !(r === 0 && c === 0)) {
        if (mir.kind === "/") [dr, dc] = [-dc, -dr];
        else [dr, dc] = [dc, dr];
      }
      r += dr; c += dc;
    }
    return { beamSet: new Set(beamCells), hitTargets };
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let puzzle = null;
    let cellEls = [];
    let moves = 0;
    let finished = false;
    let paused = false;

    function paint() {
      const { n, mirrors, targets } = puzzle;
      const { beamSet, hitTargets } = traceLaser(n, mirrors, targets);
      const mMap = new Map(mirrors.map((m) => [`${m.r},${m.c}`, m]));
      const tSet = new Set(targets.map(([r, c]) => `${r},${c}`));

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const k = `${r},${c}`;
          const el = cellEls[r * n + c];
          el.className = "lm-cell";
          if (beamSet.has(k)) el.classList.add("beam");
          if (r === 0 && c === 0) {
            el.classList.add("emitter");
            el.textContent = "▶";
          } else if (mMap.has(k)) {
            el.classList.add("mirror");
            el.textContent = mMap.get(k).kind === "/" ? "╱" : "╲";
          } else if (tSet.has(k)) {
            el.classList.add(hitTargets.has(k) ? "crystal-lit" : "crystal");
            el.textContent = "◆";
          } else {
            el.textContent = "";
          }
        }
      }
      ctx.updateStat("hits", `${hitTargets.size}/${targets.length}`);
      ctx.updateStat("moves", String(moves));
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(hitTargets.size / targets.length, `${hitTargets.size} / ${targets.length} Crystals Lit`);
      }
      if (!finished && hitTargets.size === targets.length) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: moves <= mirrors.length + 2 ? 3 : 2, summary: `Lit all crystal targets in ${moves} rotations` });
      }
    }

    function start() {
      puzzle = makeLaserLevel(cfg);
      moves = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "hits", label: "Crystals", value: `0/${puzzle.targets.length}` },
        { key: "moves", label: "Turns", value: "0" },
      ]);

      const board = document.createElement("div");
      board.className = "sp-board";
      board.style.gridTemplateColumns = `repeat(${puzzle.n}, 1fr)`;
      board.style.gap = "4px";
      const mMap = new Map(puzzle.mirrors.map((m) => [`${m.r},${m.c}`, m]));

      for (let r = 0; r < puzzle.n; r++) {
        for (let c = 0; c < puzzle.n; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "lm-cell";
          const mir = mMap.get(`${r},${c}`);
          if (mir) {
            btn.addEventListener("click", () => {
              if (finished || paused) return;
              mir.kind = mir.kind === "/" ? "\\" : "/";
              moves += 1;
              global.ArcadeSound.click();
              paint();
            });
          }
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
    id: "laser-mirror",
    title: "Laser Mirror Bounce",
    category: "Optics Logic",
    group: "puzzle",
    cover: "assets/covers/laser-mirror.svg",
    summary: "Rotate 45-degree prisms to ricochet laser beams into all crystal targets.",
    levels: LEVELS,
    mount,
  });
})(window);
