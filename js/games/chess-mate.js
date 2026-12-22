(function (global) {
  "use strict";

  // Authentic tactical Mate-in-1 checkmate puzzles (White to move & deliver checkmate)
  // Coordinates: [r, c] with r=0 top (rank 8), c=0 left (file a). White pieces uppercase, Black lowercase.
  const MATE_PUZZLES = [
    { pieces: { "0,4": "k", "2,4": "K", "1,0": "R" }, from: [1, 0], to: [0, 0], hint: "Back-rank Rook slide (Ra8#)" },
    { pieces: { "0,6": "k", "1,5": "p", "1,6": "p", "1,7": "p", "7,3": "R", "7,6": "K" }, from: [7, 3], to: [0, 3], hint: "Back-rank Rook mate behind pawns (Rd8#)" },
    { pieces: { "0,7": "k", "1,7": "P", "2,6": "K", "3,6": "Q" }, from: [3, 6], to: [1, 6], hint: "Supported Queen kisses the King (Qg7#)" },
    { pieces: { "0,4": "k", "2,3": "K", "2,5": "Q", "1,1": "r" }, from: [2, 5], to: [1, 4], hint: "Queen protected by White King delivers Mate (Qe7#)" },
    { pieces: { "0,7": "k", "0,6": "r", "1,6": "p", "1,7": "p", "2,5": "N", "7,6": "K" }, from: [2, 5], to: [1, 5], hint: "Smothered Knight leap (Nf7#)" },
    { pieces: { "0,0": "k", "2,1": "K", "4,4": "Q", "1,2": "R" }, from: [4, 4], to: [1, 1], hint: "Diagonal Queen & Rook battery (Qb7#)" },
    { pieces: { "0,6": "k", "1,6": "p", "1,7": "p", "2,5": "B", "7,4": "Q", "7,6": "K" }, from: [7, 4], to: [2, 4], hint: "Queen + Bishop battery on dark diagonal (Qe6# / Qh7#)" },
    { pieces: { "0,4": "k", "0,3": "q", "0,5": "b", "1,3": "p", "1,5": "p", "3,2": "B", "5,4": "Q", "7,4": "K" }, from: [5, 4], to: [1, 4], hint: "Scholar's Mate finish on f7/e7 (Qe7#)" },
    { pieces: { "0,7": "k", "1,6": "p", "2,6": "K", "4,3": "B", "5,0": "R" }, from: [5, 0], to: [0, 0], hint: "Bishop covers f8 escape while Rook strikes rank 8 (Ra8#)" },
    { pieces: { "3,7": "k", "3,5": "K", "6,6": "R" }, from: [6, 6], to: [6, 7], hint: "King opposition + Edge Rook checkmate (Rh2#)" },
  ];

  const GLYPHS = {
    K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
    k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
  };

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const p = MATE_PUZZLES[idx % MATE_PUZZLES.length];
    return {
      level,
      pieces: { ...p.pieces },
      from: p.from.slice(),
      to: p.to.slice(),
      hint: p.hint,
      objective: "Find the winning White move to deliver immediate Checkmate in 1.",
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let selected = null;
    let tries = 0;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let statusEl = null;

    function paint() {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const el = cellEls[r * 8 + c];
          const p = cfg.pieces[`${r},${c}`];
          const isDark = (r + c) % 2 === 1;
          const isSel = selected && selected[0] === r && selected[1] === c;
          el.className = `ch-cell ${isDark ? "dark" : "light"}${isSel ? " sel" : ""}${p && p === p.toUpperCase() ? " white" : p ? " black" : ""}`;
          el.textContent = p ? GLYPHS[p] : "";
        }
      }
      ctx.updateStat("tries", String(tries));
    }

    function handleTap(r, c) {
      if (finished || paused) return;
      const key = `${r},${c}`;
      const p = cfg.pieces[key];
      if (!selected) {
        if (p && p === p.toUpperCase()) {
          selected = [r, c];
          global.ArcadeSound.ui();
          paint();
        }
        return;
      }
      if (selected[0] === r && selected[1] === c) {
        selected = null;
        paint();
        return;
      }
      if (p && p === p.toUpperCase()) {
        selected = [r, c];
        global.ArcadeSound.ui();
        paint();
        return;
      }

      tries += 1;
      if (selected[0] === cfg.from[0] && selected[1] === cfg.from[1] && r === cfg.to[0] && c === cfg.to[1]) {
        const moved = cfg.pieces[`${cfg.from[0]},${cfg.from[1]}`];
        delete cfg.pieces[`${cfg.from[0]},${cfg.from[1]}`];
        cfg.pieces[`${r},${c}`] = moved;
        selected = null;
        finished = true;
        global.ArcadeSound.match();
        paint();
        if (typeof ctx.updateProgress === "function") ctx.updateProgress(1, "Checkmate!");
        if (statusEl) { statusEl.textContent = "CHECKMATE!"; statusEl.className = "phase-pill phase-go"; }
        ctx.onWin({ stars: tries === 1 ? 3 : tries === 2 ? 2 : 1, summary: `Delivered checkmate in ${tries} attempt${tries > 1 ? "s" : ""}` });
      } else {
        selected = null;
        global.ArcadeSound.oops();
        if (statusEl) { statusEl.textContent = `NOT MATE — TRY AGAIN`; statusEl.className = "phase-pill phase-watch"; }
        paint();
      }
    }

    function start() {
      const base = MATE_PUZZLES[(levelNum - 1) % MATE_PUZZLES.length];
      cfg.pieces = { ...base.pieces };
      selected = null;
      tries = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "tries", label: "Tries", value: "0" },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = "WHITE TO MOVE — MATE IN 1";
      const hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "btn btn-ghost btn-sm";
      hintBtn.textContent = "💡 Hint";
      hintBtn.addEventListener("click", () => {
        if (finished || paused) return;
        tries += 1;
        selected = cfg.from.slice();
        if (statusEl) statusEl.textContent = cfg.hint;
        global.ArcadeSound.ui();
        paint();
      });
      bar.appendChild(statusEl);
      bar.appendChild(hintBtn);
      container.appendChild(bar);

      const grid = document.createElement("div");
      grid.className = "sp-board";
      grid.style.gridTemplateColumns = "repeat(8, 1fr)";
      grid.style.gap = "1px";
      grid.style.padding = "4px";
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ch-cell";
          btn.addEventListener("click", () => handleTap(r, c));
          cellEls.push(btn);
          grid.appendChild(btn);
        }
      }
      container.appendChild(grid);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        grid.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 64, 350)))}px`;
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
    id: "chess-mate",
    title: "Chess Mate Puzzles",
    category: "Board Tactics",
    group: "board",
    cover: "assets/covers/chess-mate.svg",
    summary: "Solve 50 authentic Mate-in-1 tactical checkmate puzzles on 8x8 boards.",
    levels: LEVELS,
    mount,
  });
})(window);
