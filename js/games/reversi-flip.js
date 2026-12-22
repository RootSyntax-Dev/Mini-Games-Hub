(function (global) {
  "use strict";

  const SIZE = 8;
  const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const CORNERS = new Set(["0,0", "0,7", "7,0", "7,7"]);

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const smartness = Math.min(0.98, 0.35 + idx * 0.013);
    return {
      level,
      smartness,
      objective: "Outflank cyan AI discs on the 8x8 board to finish with more crimson discs.",
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let board = [];
    let turnLocked = false;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let statusEl = null;
    const timers = new Set();

    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    }

    function flipsFor(b, r, c, player) {
      if (b[r][c] !== 0) return [];
      const opp = player === 1 ? 2 : 1;
      const flips = [];
      for (const [dr, dc] of DIRS) {
        const line = [];
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && b[nr][nc] === opp) {
          line.push([nr, nc]);
          nr += dr; nc += dc;
        }
        if (line.length > 0 && nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && b[nr][nc] === player) {
          flips.push(...line);
        }
      }
      return flips;
    }

    function legalMoves(b, player) {
      const res = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const fl = flipsFor(b, r, c, player);
          if (fl.length > 0) res.push({ r, c, fl });
        }
      }
      return res;
    }

    function counts() {
      let p1 = 0, p2 = 0;
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 1) p1 += 1;
        else if (board[r][c] === 2) p2 += 1;
      }
      return { p1, p2 };
    }

    function finishGame() {
      finished = true;
      const { p1, p2 } = counts();
      if (p1 >= p2) {
        global.ArcadeSound.match();
        ctx.onWin({ stars: p1 - p2 >= 16 ? 3 : p1 - p2 >= 6 ? 2 : 1, summary: `Captured ${p1} vs ${p2} discs` });
      } else {
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `AI led ${p2} vs ${p1} discs` });
      }
    }

    function paint(legalSet) {
      const { p1, p2 } = counts();
      const legal = legalSet || new Set(legalMoves(board, 1).map((m) => `${m.r},${m.c}`));
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const el = cellEls[r * SIZE + c];
          const v = board[r][c];
          el.className = "rv-cell";
          if (v === 1) el.innerHTML = `<span class="rv-disc p1"></span>`;
          else if (v === 2) el.innerHTML = `<span class="rv-disc p2"></span>`;
          else if (!turnLocked && !finished && legal.has(`${r},${c}`)) el.innerHTML = `<span class="rv-dot"></span>`;
          else el.innerHTML = "";
        }
      }
      ctx.updateStat("score", `${p1} — ${p2}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress((p1 + p2) / 64, `You ${p1} — ${p2} AI`);
      }
    }

    function runAiTurn() {
      if (finished || paused) { turnLocked = false; return; }
      const aiMoves = legalMoves(board, 2);
      if (!aiMoves.length) {
        const myNext = legalMoves(board, 1);
        if (!myNext.length) { finishGame(); return; }
        turnLocked = false;
        if (statusEl) { statusEl.textContent = "AI PASSED — YOUR TURN"; statusEl.className = "phase-pill phase-go"; }
        paint();
        return;
      }

      let pick = aiMoves[Math.floor(Math.random() * aiMoves.length)];
      if (Math.random() <= cfg.smartness) {
        pick = aiMoves.slice().sort((a, b) => {
          const sa = (CORNERS.has(`${a.r},${a.c}`) ? 50 : 0) + a.fl.length;
          const sb = (CORNERS.has(`${b.r},${b.c}`) ? 50 : 0) + b.fl.length;
          return sb - sa;
        })[0];
      }

      board[pick.r][pick.c] = 2;
      pick.fl.forEach(([fr, fc]) => { board[fr][fc] = 2; });
      global.ArcadeSound.slide();

      const myNext = legalMoves(board, 1);
      if (!myNext.length) {
        if (!legalMoves(board, 2).length) {
          paint(new Set());
          finishGame();
          return;
        }
        paint(new Set());
        if (statusEl) { statusEl.textContent = "NO MOVES — AI AGAIN"; statusEl.className = "phase-pill phase-watch"; }
        later(runAiTurn, 420);
        return;
      }
      turnLocked = false;
      if (statusEl) { statusEl.textContent = "YOUR TURN (CRIMSON)"; statusEl.className = "phase-pill phase-go"; }
      paint();
    }

    function handleMove(r, c) {
      if (finished || paused || turnLocked) return;
      const fl = flipsFor(board, r, c, 1);
      if (!fl.length) return;
      board[r][c] = 1;
      fl.forEach(([fr, fc]) => { board[fr][fc] = 1; });
      global.ArcadeSound.click();
      turnLocked = true;
      paint(new Set());
      if (statusEl) { statusEl.textContent = "AI THINKING..."; statusEl.className = "phase-pill phase-watch"; }
      later(runAiTurn, 280);
    }

    function start() {
      clearTimers();
      board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
      board[3][3] = 2; board[3][4] = 1;
      board[4][3] = 1; board[4][4] = 2;
      turnLocked = false;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Discs", value: "2 — 2" },
      ]);

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = "YOUR TURN (CRIMSON)";
      container.appendChild(statusEl);

      const grid = document.createElement("div");
      grid.className = "sp-board";
      grid.style.gridTemplateColumns = "repeat(8, 1fr)";
      grid.style.gap = "2px";
      grid.style.padding = "5px";

      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "rv-cell";
          btn.addEventListener("click", () => handleMove(r, c));
          cellEls.push(btn);
          grid.appendChild(btn);
        }
      }
      container.appendChild(grid);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        grid.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 54, 350)))}px`;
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
      unmount: clearTimers,
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "reversi-flip",
    title: "Reversi / Othello",
    category: "Board Strategy",
    group: "board",
    cover: "assets/covers/reversi-flip.svg",
    summary: "Outflank AI discs across an 8x8 board to flip rows and claim corners.",
    levels: LEVELS,
    mount,
  });
})(window);
