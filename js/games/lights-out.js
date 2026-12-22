(function (global) {
  "use strict";

  function seededClicks(level, size, count) {
    const coords = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) coords.push([r, c]);
    }
    let s = (level * 1103515245 + 12345) >>> 0;
    for (let i = coords.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      [coords[i], coords[j]] = [coords[j], coords[i]];
    }
    return coords.slice(0, Math.min(count, coords.length));
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let size = 3, count = 2 + Math.floor(idx / 3);
    if (level > 34) { size = 5; count = Math.min(10, 5 + Math.floor((level - 35) / 3)); }
    else if (level > 14) { size = 4; count = Math.min(8, 3 + Math.floor((level - 15) / 4)); }
    else { count = Math.min(5, 2 + Math.floor(idx / 3)); }
    const solution = seededClicks(level, size, count);
    const maxMoves = level <= 14 ? null : solution.length + (level > 34 ? 4 : 6);
    return {
      level,
      size,
      solution,
      maxMoves,
      objective: maxMoves
        ? `Shut off all ${size}x${size} nodes within ${maxMoves} moves (Par ${solution.length}).`
        : `Shut off every ${size}x${size} switch (Par ${solution.length}).`,
    };
  });

  function toggleCell(grid, r, c) {
    const n = grid.length;
    [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n) grid[nr][nc] = 1 - grid[nr][nc];
    });
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const size = cfg.size;
    let grid = [];
    let cellEls = [];
    let remainingTargets = new Set();
    let undoStack = [];
    let moves = 0;
    let hints = 0;
    let hintKey = null;
    let won = false;
    let paused = false;
    let undoBtn = null;

    function syncBoard() {
      let litCount = 0;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const on = grid[r][c] === 1;
          if (on) litCount += 1;
          const el = cellEls[r * size + c];
          el.className = `lo-cell${on ? " on" : ""}${hintKey === `${r},${c}` ? " hinted" : ""}`;
          el.textContent = on ? "ON" : "OFF";
        }
      }
      ctx.updateStat("moves", cfg.maxMoves ? `${moves}/${cfg.maxMoves}` : String(moves));
      ctx.updateStat("lit", String(litCount));
      if (undoBtn) undoBtn.disabled = undoStack.length === 0 || won;
    }

    function applyToggle(r, c, recordUndo) {
      if (recordUndo) undoStack.push([r, c]);
      hintKey = null;
      toggleCell(grid, r, c);
      const key = `${r},${c}`;
      if (remainingTargets.has(key)) remainingTargets.delete(key);
      else remainingTargets.add(key);
      global.ArcadeSound.switchClick(grid[r][c] === 1);
    }

    function clickTile(r, c) {
      if (won || paused) return;
      moves += 1;
      applyToggle(r, c, true);
      syncBoard();

      if (grid.every((row) => row.every((v) => v === 0))) {
        won = true;
        const par = cfg.solution.length;
        const stars = moves <= par && hints === 0 ? 3 : moves <= par + 3 ? 2 : 1;
        ctx.onWin({ stars, summary: `Powered off ${size}x${size} in ${moves} moves` });
      } else if (cfg.maxMoves && moves >= cfg.maxMoves) {
        won = true;
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Out of circuit moves (${moves}/${cfg.maxMoves})` });
      }
    }

    function undoStep() {
      if (won || paused || !undoStack.length) return;
      const [r, c] = undoStack.pop();
      moves = Math.max(0, moves - 1);
      applyToggle(r, c, false);
      syncBoard();
    }

    function showHint() {
      if (won || paused) return;
      hints += 1;
      const first = Array.from(remainingTargets)[0];
      if (first) hintKey = first;
      else {
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (grid[r][c] === 1) { hintKey = `${r},${c}`; break; }
          }
          if (hintKey) break;
        }
      }
      global.ArcadeSound.ui();
      syncBoard();
    }

    function start() {
      moves = 0;
      hints = 0;
      hintKey = null;
      won = false;
      paused = false;
      undoStack = [];
      cellEls = [];
      grid = Array.from({ length: size }, () => Array(size).fill(0));
      remainingTargets = new Set();
      cfg.solution.forEach(([r, c]) => {
        toggleCell(grid, r, c);
        remainingTargets.add(`${r},${c}`);
      });

      container.innerHTML = "";
      ctx.initStats([
        { key: "moves", label: "Moves", value: cfg.maxMoves ? `0/${cfg.maxMoves}` : "0" },
        { key: "lit", label: "Lit", value: "0" },
        { key: "par", label: "Par", value: String(cfg.solution.length) },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "btn btn-ghost btn-sm";
      undoBtn.textContent = "↶ Undo";
      undoBtn.disabled = true;
      undoBtn.addEventListener("click", undoStep);

      const hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "btn btn-ghost btn-sm";
      hintBtn.textContent = "💡 Optimal Hint";
      hintBtn.addEventListener("click", showHint);

      bar.appendChild(undoBtn);
      bar.appendChild(hintBtn);
      container.appendChild(bar);

      const board = document.createElement("div");
      board.className = "lo-board";
      board.style.setProperty("--cols", String(size));

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 340, height: 420 };
        const maxSide = Math.max(200, Math.min(vp.width, vp.height - 48, size * 78));
        board.style.width = `${Math.floor(maxSide)}px`;
      };

      const frag = document.createDocumentFragment();
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "lo-cell";
          btn.addEventListener("click", () => clickTile(r, c));
          cellEls.push(btn);
          frag.appendChild(btn);
        }
      }
      board.appendChild(frag);
      container.appendChild(board);
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      syncBoard();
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
    id: "lights-out",
    title: "Circuit Lights Out",
    category: "Circuit",
    group: "logic",
    cover: "assets/covers/lights-out.svg",
    summary: "50 guaranteed-solvable 3x3 to 5x5 toggle circuits with Undo and Hints.",
    levels: LEVELS,
    mount,
  });
})(window);
