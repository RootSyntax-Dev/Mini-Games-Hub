(function (global) {
  "use strict";

  const COLORS = ["#e11d48", "#38bdf8", "#22c55e", "#eab308", "#a855f7", "#f97316", "#ec4899"];

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Exact partition generator -> 100% guaranteed tilable board
  function buildPolyPuzzle(cfg) {
    const n = cfg.size;
    const rand = rngFor(cfg.level * 3571 + n * 41);
    const owner = Array.from({ length: n }, () => Array(n).fill(-1));
    const pieces = [];
    let pid = 0;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (owner[r][c] !== -1) continue;
        const cells = [[r, c]];
        owner[r][c] = pid;
        const targetLen = Math.min(cfg.maxPiece, 2 + Math.floor(rand() * 3));
        while (cells.length < targetLen) {
          const [cr, cc] = cells[Math.floor(rand() * cells.length)];
          const opts = [[-1, 0], [1, 0], [0, -1], [0, 1]]
            .map(([dr, dc]) => [cr + dr, cc + dc])
            .filter(([nr, nc]) => nr >= 0 && nr < n && nc >= 0 && nc < n && owner[nr][nc] === -1);
          if (!opts.length) break;
          const [pr, pc] = opts[Math.floor(rand() * opts.length)];
          owner[pr][pc] = pid;
          cells.push([pr, pc]);
        }
        const minR = Math.min(...cells.map((x) => x[0]));
        const minC = Math.min(...cells.map((x) => x[1]));
        pieces.push({
          id: pid,
          col: COLORS[pid % COLORS.length],
          shape: cells.map(([cr, cc]) => [cr - minR, cc - minC]),
          placedAt: null,
        });
        pid += 1;
      }
    }
    return { n, pieces };
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 30 ? 5 : 4;
    const maxPiece = level > 20 ? 4 : 3;
    return {
      level,
      size,
      maxPiece,
      objective: `Select colored polyomino pieces below and place them to fill every ${size}x${size} slot.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let puzzle = null;
    let board = [];
    let activePieceId = 0;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let tray = null;

    function paint() {
      const n = puzzle.n;
      let filled = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const pid = board[r][c];
          const el = cellEls[r * n + c];
          if (pid >= 0) {
            filled += 1;
            const p = puzzle.pieces[pid];
            el.style.background = p.col;
            el.className = "hx-cell filled";
          } else {
            el.style.background = "";
            el.className = "hx-cell";
          }
        }
      }

      tray.innerHTML = "";
      puzzle.pieces.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `hx-piece-btn${activePieceId === p.id ? " active" : ""}${p.placedAt ? " used" : ""}`;
        b.style.borderColor = p.col;
        b.innerHTML = `<span style="color:${p.col}">■</span> ${p.shape.length}u`;
        b.addEventListener("click", () => {
          if (p.placedAt) {
            // Remove placed piece back to tray
            for (let rr = 0; rr < n; rr++) for (let cc = 0; cc < n; cc++) if (board[rr][cc] === p.id) board[rr][cc] = -1;
            p.placedAt = null;
          }
          activePieceId = p.id;
          global.ArcadeSound.ui();
          paint();
        });
        tray.appendChild(b);
      });

      const placedCnt = puzzle.pieces.filter((p) => p.placedAt !== null).length;
      ctx.updateStat("placed", `${placedCnt}/${puzzle.pieces.length}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(filled / (n * n), `${placedCnt} / ${puzzle.pieces.length} Pieces`);
      }
      if (!finished && filled === n * n) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: 3, summary: `Tiled all ${puzzle.pieces.length} blocks cleanly!` });
      }
    }

    function tryPlace(r, c) {
      if (finished || paused) return;
      const n = puzzle.n;
      const existing = board[r][c];
      if (existing >= 0) {
        // Clicking an occupied cell picks that piece back up
        const rem = puzzle.pieces[existing];
        for (let rr = 0; rr < n; rr++) for (let cc = 0; cc < n; cc++) if (board[rr][cc] === rem.id) board[rr][cc] = -1;
        rem.placedAt = null;
        activePieceId = rem.id;
        global.ArcadeSound.ui();
        paint();
        return;
      }

      const p = puzzle.pieces[activePieceId];
      if (!p) return;
      if (p.placedAt) {
        for (let rr = 0; rr < n; rr++) for (let cc = 0; cc < n; cc++) if (board[rr][cc] === p.id) board[rr][cc] = -1;
        p.placedAt = null;
      }
      const fits = p.shape.every(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        return nr >= 0 && nr < n && nc >= 0 && nc < n && board[nr][nc] === -1;
      });
      if (!fits) {
        global.ArcadeSound.oops();
        return;
      }
      p.shape.forEach(([dr, dc]) => { board[r + dr][c + dc] = p.id; });
      p.placedAt = [r, c];
      const nxt = puzzle.pieces.find((x) => !x.placedAt);
      if (nxt) activePieceId = nxt.id;
      global.ArcadeSound.click();
      paint();
    }

    function start() {
      puzzle = buildPolyPuzzle(cfg);
      board = Array.from({ length: puzzle.n }, () => Array(puzzle.n).fill(-1));
      activePieceId = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "placed", label: "Pieces", value: `0/${puzzle.pieces.length}` },
      ]);

      const boardEl = document.createElement("div");
      boardEl.className = "sp-board";
      boardEl.style.gridTemplateColumns = `repeat(${puzzle.n}, 1fr)`;
      boardEl.style.gap = "5px";
      for (let r = 0; r < puzzle.n; r++) {
        for (let c = 0; c < puzzle.n; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "hx-cell";
          btn.addEventListener("click", () => tryPlace(r, c));
          cellEls.push(btn);
          boardEl.appendChild(btn);
        }
      }
      container.appendChild(boardEl);

      tray = document.createElement("div");
      tray.className = "ingame-bar";
      container.appendChild(tray);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        boardEl.style.width = `${Math.floor(Math.max(200, Math.min(vp.width, vp.height - 84, 320)))}px`;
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
    id: "hexa-fit",
    title: "Hexa Block Fit",
    category: "Shape Logic",
    group: "puzzle",
    cover: "assets/covers/hexa-fit.svg",
    summary: "Place colorful polyomino blocks neatly to fill every target board slot.",
    levels: LEVELS,
    mount,
  });
})(window);
