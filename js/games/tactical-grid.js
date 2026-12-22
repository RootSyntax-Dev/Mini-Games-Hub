(function (global) {
  "use strict";

  const BLOCKED_PRESETS = [
    [6, 18, 12],
    [0, 12, 24],
    [4, 12, 20],
    [2, 10, 14, 22],
    [6, 8, 16, 18],
  ];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let size = 3;
    let winLen = 3;
    let bestOf = 3;
    let targetWins = 2;
    let blocked = [];

    if (level > 40) {
      size = 5;
      winLen = 4;
      bestOf = 5;
      targetWins = 3;
      blocked = BLOCKED_PRESETS[(level - 41) % BLOCKED_PRESETS.length].slice();
    } else if (level > 30) {
      size = 4;
      winLen = 4;
      bestOf = 5;
      targetWins = 3;
    } else if (level > 15) {
      size = 3;
      winLen = 3;
      bestOf = 5;
      targetWins = 3;
    }

    const smartness = level > 30
      ? Math.min(0.96, 0.72 + (level - 31) * 0.012)
      : Math.min(0.98, 0.56 + idx * 0.015);

    return {
      level,
      size,
      winLen,
      bestOf,
      targetWins,
      blocked,
      smartness,
      objective: `Best of ${bestOf} (First to ${targetWins} wins) on ${size}x${size}${blocked.length ? " Blocked Arena" : ""} — ${winLen}-in-a-row.`,
    };
  });

  function buildLines(size, winLen, blockedSet) {
    const lines = [];
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        for (const [dr, dc] of dirs) {
          const er = r + dr * (winLen - 1);
          const ec = c + dc * (winLen - 1);
          if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
          const seg = [];
          let valid = true;
          for (let k = 0; k < winLen; k++) {
            const idx = (r + dr * k) * size + (c + dc * k);
            if (blockedSet.has(idx)) { valid = false; break; }
            seg.push(idx);
          }
          if (valid) lines.push(seg);
        }
      }
    }
    return lines;
  }

  function findWinner(board, lines) {
    for (const line of lines) {
      const first = board[line[0]];
      if (first && first !== "BLK" && line.every((idx) => board[idx] === first)) {
        return { player: first, line };
      }
    }
    return null;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const blockedSet = new Set(cfg.blocked || []);
    const lines = buildLines(cfg.size, cfg.winLen, blockedSet);
    let board = [];
    let cellEls = [];
    let myWins = 0;
    let aiWins = 0;
    let roundNum = 1;
    let starterNext = "X";
    let roundLocked = false;
    let finished = false;
    let paused = false;
    let statusEl = null;
    let strikeLine = null;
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

    function updateSeriesHud() {
      ctx.updateStat("score", `${myWins} — ${aiWins}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(myWins / cfg.targetWins, `You ${myWins} — ${aiWins} AI • First to ${cfg.targetWins} Wins`);
      }
    }

    function chooseAiMove() {
      const empty = [];
      for (let i = 0; i < board.length; i++) if (!board[i]) empty.push(i);
      if (!empty.length) return -1;

      if (Math.random() > cfg.smartness) {
        return empty[Math.floor(Math.random() * empty.length)];
      }

      // 1. Immediate Win or Block
      for (const p of ["O", "X"]) {
        for (const i of empty) {
          board[i] = p;
          const win = findWinner(board, lines);
          board[i] = null;
          if (win) return i;
        }
      }

      // 2. Minimax with Alpha-Beta on 3x3
      if (cfg.size === 3) {
        let bestScore = -Infinity;
        let bestMove = empty[0];
        function mm(depth, isMax, alpha, beta) {
          const w = findWinner(board, lines);
          if (w) return w.player === "O" ? 10 - depth : depth - 10;
          if (board.every((v) => v !== null)) return 0;
          if (isMax) {
            let best = -Infinity;
            for (let i = 0; i < 9; i++) {
              if (!board[i]) {
                board[i] = "O";
                best = Math.max(best, mm(depth + 1, false, alpha, beta));
                board[i] = null;
                alpha = Math.max(alpha, best);
                if (beta <= alpha) break;
              }
            }
            return best;
          }
          let best = Infinity;
          for (let i = 0; i < 9; i++) {
            if (!board[i]) {
              board[i] = "X";
              best = Math.min(best, mm(depth + 1, true, alpha, beta));
              board[i] = null;
              beta = Math.min(beta, best);
              if (beta <= alpha) break;
            }
          }
          return best;
        }
        for (const i of empty) {
          board[i] = "O";
          const sc = mm(0, false, -Infinity, Infinity);
          board[i] = null;
          if (sc > bestScore) { bestScore = sc; bestMove = i; }
        }
        return bestMove;
      }

      // 3. Smart Fork-Blocking & Line Heuristic on 4x4 / 5x5
      let bestMove = empty[0];
      let bestScore = -Infinity;
      const centerIdx = Math.floor((cfg.size * cfg.size) / 2);
      for (const i of empty) {
        let sc = i === centerIdx ? 4 : 0;
        let forksX = 0;
        for (const line of lines) {
          if (!line.includes(i)) continue;
          const vals = line.map((idx) => board[idx]);
          const oCnt = vals.filter((v) => v === "O").length;
          const xCnt = vals.filter((v) => v === "X").length;
          if (xCnt === 0) sc += 4 + oCnt * 8;
          if (oCnt === 0) {
            sc += 3 + xCnt * 9;
            if (xCnt >= cfg.winLen - 2) forksX += 1;
          }
        }
        if (forksX >= 2) sc += 25;
        if (sc > bestScore) { bestScore = sc; bestMove = i; }
      }
      return bestMove;
    }

    function showStrike(winLine) {
      if (!strikeLine) return;
      if (!winLine || !winLine.length) {
        strikeLine.classList.remove("show");
        return;
      }
      const first = winLine[0];
      const last = winLine[winLine.length - 1];
      const r1 = Math.floor(first / cfg.size), c1 = first % cfg.size;
      const r2 = Math.floor(last / cfg.size), c2 = last % cfg.size;
      const step = 100 / cfg.size;
      strikeLine.setAttribute("x1", (c1 + 0.5) * step);
      strikeLine.setAttribute("y1", (r1 + 0.5) * step);
      strikeLine.setAttribute("x2", (c2 + 0.5) * step);
      strikeLine.setAttribute("y2", (r2 + 0.5) * step);
      strikeLine.classList.add("show");
    }

    function paintBoard(winLine) {
      const winSet = new Set(winLine || []);
      for (let i = 0; i < board.length; i++) {
        const el = cellEls[i];
        const v = board[i];
        if (v === "BLK") {
          el.textContent = "■";
          el.className = "ttt-cell blocked";
          el.disabled = true;
        } else {
          el.disabled = false;
          el.textContent = v || "";
          el.className = `ttt-cell${v === "X" ? " x" : v === "O" ? " o" : ""}${winSet.has(i) ? " win" : ""}`;
        }
      }
      showStrike(winLine);
      updateSeriesHud();
    }

    function aiTurn() {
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
          statusEl.textContent = `R${roundNum} · You ${myWins}—${aiWins} AI • Your Turn (X)`;
          statusEl.className = "phase-pill phase-go";
        }
        paintBoard(null);
      }
    }

    function resetRound() {
      board = Array.from({ length: cfg.size * cfg.size }, (_, idx) => (blockedSet.has(idx) ? "BLK" : null));
      paintBoard(null);
      if (starterNext === "O") {
        roundLocked = true;
        if (statusEl) {
          statusEl.textContent = `R${roundNum} · AI Opens (O)...`;
          statusEl.className = "phase-pill phase-watch";
        }
        later(aiTurn, 320);
      } else {
        roundLocked = false;
        if (statusEl) {
          statusEl.textContent = `R${roundNum} · You ${myWins}—${aiWins} AI • First to ${cfg.targetWins} Wins`;
          statusEl.className = "phase-pill phase-go";
        }
      }
    }

    function endRound(winnerObj) {
      roundLocked = true;
      paintBoard(winnerObj ? winnerObj.line : null);
      roundNum += 1;
      starterNext = starterNext === "X" ? "O" : "X";

      if (winnerObj && winnerObj.player === "X") {
        myWins += 1;
        global.ArcadeSound.match();
        updateSeriesHud();
        if (myWins >= cfg.targetWins) {
          finished = true;
          ctx.onWin({ stars: aiWins === 0 ? 3 : aiWins === 1 ? 2 : 1, summary: `Series won ${myWins}-${aiWins} on ${cfg.size}x${cfg.size}` });
          return;
        }
        if (statusEl) statusEl.textContent = `YOU WON ROUND! (${myWins}—${aiWins})`;
        later(resetRound, 800);
      } else if (winnerObj && winnerObj.player === "O") {
        aiWins += 1;
        global.ArcadeSound.oops();
        updateSeriesHud();
        if (aiWins >= cfg.targetWins) {
          finished = true;
          ctx.onFail({ summary: `AI won series ${aiWins}-${myWins} on ${cfg.size}x${cfg.size}` });
          return;
        }
        if (statusEl) statusEl.textContent = `AI TOOK ROUND (${myWins}—${aiWins})`;
        later(resetRound, 800);
      } else {
        global.ArcadeSound.ui();
        if (statusEl) statusEl.textContent = `DRAW! ROUND ${roundNum}...`;
        later(resetRound, 680);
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
        statusEl.textContent = `You ${myWins}—${aiWins} AI • AI Thinking...`;
        statusEl.className = "phase-pill phase-watch";
      }
      later(aiTurn, 260);
    }

    function start() {
      clearTimers();
      myWins = 0;
      aiWins = 0;
      roundNum = 1;
      starterNext = "X";
      finished = false;
      paused = false;
      roundLocked = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Series", value: "0 — 0" },
        { key: "goal", label: "Target", value: `First to ${cfg.targetWins}` },
      ]);

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = `You 0 — 0 AI • First to ${cfg.targetWins} Wins`;
      container.appendChild(statusEl);

      const wrap = document.createElement("div");
      wrap.className = "ttt-wrap";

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

      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("class", "ttt-strike-svg");
      strikeLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      strikeLine.setAttribute("class", "ttt-strike-line");
      svg.appendChild(strikeLine);
      grid.appendChild(svg);

      wrap.appendChild(grid);
      container.appendChild(wrap);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 320, height: 420 };
        const side = Math.max(210, Math.min(vp.width, vp.height - 54, cfg.size >= 5 ? 360 : 340));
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
    group: "board",
    cover: "assets/covers/tactical-grid.svg",
    summary: "50 best-of-3 & best-of-5 AI duels across 3x3, 4x4 & 5x5 blocked arenas.",
    levels: LEVELS,
    mount,
  });
})(window);
