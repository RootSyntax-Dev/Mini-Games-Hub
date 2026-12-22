(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 20 ? 4 : 3;
    const targetWins = level >= 12 ? 2 : 1;
    const smartness = level > 20
      ? Math.min(0.95, 0.52 + (level - 21) * 0.015)
      : Math.min(0.98, 0.45 + idx * 0.028);
    return {
      level,
      size,
      targetWins,
      smartness,
      objective: `Win ${targetWins} round${targetWins > 1 ? "s" : ""} on the ${size}x${size} tactical grid (${size}-in-a-row).`,
    };
  });

  function buildLines(size) {
    const lines = [];
    for (let r = 0; r < size; r++) {
      lines.push(Array.from({ length: size }, (_, c) => r * size + c));
    }
    for (let c = 0; c < size; c++) {
      lines.push(Array.from({ length: size }, (_, r) => r * size + c));
    }
    lines.push(Array.from({ length: size }, (_, i) => i * size + i));
    lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
    return lines;
  }

  function findWinner(board, lines) {
    for (const line of lines) {
      const first = board[line[0]];
      if (first && line.every((idx) => board[idx] === first)) {
        return { player: first, line };
      }
    }
    return null;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const lines = buildLines(cfg.size);
    let board = [];
    let cellEls = [];
    let myWins = 0;
    let aiWins = 0;
    let roundLocked = false;
    let finished = false;
    let paused = false;
    let statusEl = null;
    const timers = new Set();

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    }

    function later(fn, ms) {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    }

    function chooseAiMove() {
      const empty = [];
      for (let i = 0; i < board.length; i++) if (!board[i]) empty.push(i);
      if (!empty.length) return -1;

      if (Math.random() > cfg.smartness) {
        return empty[Math.floor(Math.random() * empty.length)];
      }

      // Immediate win or block check
      for (const p of ["O", "X"]) {
        for (const i of empty) {
          board[i] = p;
          const win = findWinner(board, lines);
          board[i] = null;
          if (win) return i;
        }
      }

      // Full Minimax on 3x3 when smartness high
      if (cfg.size === 3) {
        let bestScore = -Infinity;
        let bestMove = empty[0];
        function mm(depth, isMax) {
          const w = findWinner(board, lines);
          if (w) return w.player === "O" ? 10 - depth : depth - 10;
          if (board.every((v) => v !== null)) return 0;
          let best = isMax ? -Infinity : Infinity;
          for (let i = 0; i < 9; i++) {
            if (!board[i]) {
              board[i] = isMax ? "O" : "X";
              const sc = mm(depth + 1, !isMax);
              board[i] = null;
              best = isMax ? Math.max(best, sc) : Math.min(best, sc);
            }
          }
          return best;
        }
        for (const i of empty) {
          board[i] = "O";
          const sc = mm(0, false);
          board[i] = null;
          if (sc > bestScore) { bestScore = sc; bestMove = i; }
        }
        return bestMove;
      }

      // 4x4 Tactical fork/line heuristic
      let bestMove = empty[0];
      let bestScore = -1;
      for (const i of empty) {
        let sc = 0;
        for (const line of lines) {
          if (!line.includes(i)) continue;
          const vals = line.map((idx) => board[idx]);
          if (!vals.includes("X")) sc += 3 + vals.filter((v) => v === "O").length * 5;
          if (!vals.includes("O")) sc += 2 + vals.filter((v) => v === "X").length * 4;
        }
        if (sc > bestScore) { bestScore = sc; bestMove = i; }
      }
      return bestMove;
    }

    function paintBoard(winLine) {
      const winSet = new Set(winLine || []);
      for (let i = 0; i < board.length; i++) {
        const el = cellEls[i];
        const v = board[i];
        el.textContent = v || "";
        el.className = `ttt-cell${v === "X" ? " x" : v === "O" ? " o" : ""}${winSet.has(i) ? " win" : ""}`;
      }
      ctx.updateStat("score", `${myWins}-${aiWins}`);
    }

    function resetRound() {
      board = Array(cfg.size * cfg.size).fill(null);
      roundLocked = false;
      if (statusEl) {
        statusEl.textContent = "YOUR TURN (X)";
        statusEl.className = "phase-pill phase-go";
      }
      paintBoard(null);
    }

    function endRound(winnerObj) {
      roundLocked = true;
      paintBoard(winnerObj ? winnerObj.line : null);
      if (winnerObj && winnerObj.player === "X") {
        myWins += 1;
        global.ArcadeSound.match();
        ctx.updateStat("score", `${myWins}-${aiWins}`);
        if (myWins >= cfg.targetWins) {
          finished = true;
          ctx.onWin({ stars: aiWins === 0 ? 3 : 2, summary: `Won ${myWins}-${aiWins} on ${cfg.size}x${cfg.size}` });
          return;
        }
        if (statusEl) statusEl.textContent = "ROUND WON! NEXT ROUND...";
        later(resetRound, 750);
      } else if (winnerObj && winnerObj.player === "O") {
        aiWins += 1;
        global.ArcadeSound.oops();
        ctx.updateStat("score", `${myWins}-${aiWins}`);
        if (aiWins >= cfg.targetWins) {
          finished = true;
          ctx.onFail({ summary: `AI won ${aiWins}-${myWins} on ${cfg.size}x${cfg.size}` });
          return;
        }
        if (statusEl) statusEl.textContent = "AI TOOK ROUND! NEXT ROUND...";
        later(resetRound, 750);
      } else {
        global.ArcadeSound.ui();
        if (statusEl) statusEl.textContent = "DRAW! REPLAYING ROUND...";
        later(resetRound, 650);
      }
    }

    function handleMove(idx) {
      if (finished || paused || roundLocked || board[idx]) return;
      board[idx] = "X";
      global.ArcadeSound.click();
      const w1 = findWinner(board, lines);
      if (w1 || board.every((v) => v !== null)) {
        endRound(w1);
        return;
      }

      roundLocked = true;
      paintBoard(null);
      if (statusEl) {
        statusEl.textContent = "AI THINKING...";
        statusEl.className = "phase-pill phase-watch";
      }

      later(() => {
        if (finished || paused) { roundLocked = false; return; }
        const aiIdx = chooseAiMove();
        if (aiIdx >= 0) {
          board[aiIdx] = "O";
          global.ArcadeSound.slide();
        }
        const w2 = findWinner(board, lines);
        if (w2 || board.every((v) => v !== null)) {
          endRound(w2);
        } else {
          roundLocked = false;
          if (statusEl) {
            statusEl.textContent = "YOUR TURN (X)";
            statusEl.className = "phase-pill phase-go";
          }
          paintBoard(null);
        }
      }, 240);
    }

    function start() {
      clearTimers();
      myWins = 0;
      aiWins = 0;
      finished = false;
      paused = false;
      roundLocked = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Score", value: "0-0" },
        { key: "goal", label: "Target", value: `${cfg.targetWins} Win${cfg.targetWins > 1 ? "s" : ""}` },
      ]);

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = "YOUR TURN (X)";
      container.appendChild(statusEl);

      const grid = document.createElement("div");
      grid.className = "ttt-board";
      grid.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;

      const frag = document.createDocumentFragment();
      for (let i = 0; i < cfg.size * cfg.size; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ttt-cell";
        btn.addEventListener("click", () => handleMove(i));
        cellEls.push(btn);
        frag.appendChild(btn);
      }
      grid.appendChild(frag);
      container.appendChild(grid);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 320, height: 420 };
        const side = Math.max(200, Math.min(vp.width, vp.height - 52, 340));
        grid.style.width = `${Math.floor(side)}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      resetRound();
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
    id: "tactical-grid",
    title: "Tic-Tac-Toe Tactical",
    category: "Strategy",
    group: "logic",
    cover: "assets/covers/tactical-grid.svg",
    summary: "50 tactical duels scaling from 3x3 minimax to 4x4 Connect-4 arenas.",
    levels: LEVELS,
    mount,
  });
})(window);
