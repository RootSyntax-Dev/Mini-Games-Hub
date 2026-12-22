(function (global) {
  "use strict";

  const SIZE = 8;
  // Piece values: 0=empty, 1=Player, 2=PlayerKing, -1=AI, -2=AIKing
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const smartness = Math.min(0.96, 0.4 + idx * 0.012);
    return {
      level,
      smartness,
      objective: "Capture all cyan AI checkers diagonally (jumps are mandatory when open!).",
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let board = [];
    let selected = null;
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

    function isOwner(v, isPlayer) {
      return isPlayer ? v > 0 : v < 0;
    }

    function dirsFor(v) {
      if (Math.abs(v) === 2) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      return v > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
    }

    function movesForSide(b, isPlayer) {
      const jumps = [];
      const steps = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const v = b[r][c];
          if (!isOwner(v, isPlayer)) continue;
          dirsFor(v).forEach(([dr, dc]) => {
            const nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) return;
            if (b[nr][nc] === 0) {
              steps.push({ fr: r, fc: c, tr: nr, tc: nc, cap: null });
            } else if (isOwner(b[nr][nc], !isPlayer)) {
              const jr = nr + dr, jc = nc + dc;
              if (jr >= 0 && jr < SIZE && jc >= 0 && jc < SIZE && b[jr][jc] === 0) {
                jumps.push({ fr: r, fc: c, tr: jr, tc: jc, cap: [nr, nc] });
              }
            }
          });
        }
      }
      return jumps.length ? jumps : steps;
    }

    function applyMove(m) {
      const piece = board[m.fr][m.fc];
      board[m.fr][m.fc] = 0;
      board[m.tr][m.tc] = piece;
      if (m.cap) board[m.cap[0]][m.cap[1]] = 0;
      if (piece === 1 && m.tr === 0) board[m.tr][m.tc] = 2;
      if (piece === -1 && m.tr === SIZE - 1) board[m.tr][m.tc] = -2;
    }

    function countPieces() {
      let mine = 0, ai = 0;
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        if (board[r][c] > 0) mine += 1;
        else if (board[r][c] < 0) ai += 1;
      }
      return { mine, ai };
    }

    function paint() {
      const legal = !turnLocked && !finished ? movesForSide(board, true) : [];
      const targets = new Set(selected ? legal.filter((m) => m.fr === selected[0] && m.fc === selected[1]).map((m) => `${m.tr},${m.tc}`) : []);

      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const el = cellEls[r * SIZE + c];
          const isDark = (r + c) % 2 === 1;
          const v = board[r][c];
          const isSel = selected && selected[0] === r && selected[1] === c;
          const isTgt = targets.has(`${r},${c}`);
          el.className = `ck-cell ${isDark ? "dark" : "light"}${isSel ? " sel" : ""}${isTgt ? " tgt" : ""}`;
          if (v > 0) el.innerHTML = `<span class="ck-piece p1">${v === 2 ? "★" : ""}</span>`;
          else if (v < 0) el.innerHTML = `<span class="ck-piece p2">${v === -2 ? "★" : ""}</span>`;
          else el.innerHTML = isTgt ? `<span class="rv-dot"></span>` : "";
        }
      }
      const { mine, ai } = countPieces();
      ctx.updateStat("pieces", `${mine} vs ${ai}`);
      if (typeof ctx.updateProgress === "function") {
        const lostAi = Math.max(0, 12 - ai);
        ctx.updateProgress(lostAi / 12, `${lostAi} / 12 Captured`);
      }
    }

    function runAiTurn() {
      if (finished || paused) { turnLocked = false; return; }
      const aiMoves = movesForSide(board, false);
      if (!aiMoves.length) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: 3, summary: "Captured / boxed in all AI pieces!" });
        return;
      }
      let pick = aiMoves[Math.floor(Math.random() * aiMoves.length)];
      if (Math.random() <= cfg.smartness) {
        pick = aiMoves.slice().sort((a, b) => (b.cap ? 20 : 0) + b.tr - ((a.cap ? 20 : 0) + a.tr))[0];
      }
      applyMove(pick);
      if (pick.cap) global.ArcadeSound.bonk();
      else global.ArcadeSound.slide();

      const { mine } = countPieces();
      if (mine === 0 || movesForSide(board, true).length === 0) {
        finished = true;
        paint();
        global.ArcadeSound.oops();
        ctx.onFail({ summary: "No legal player moves remaining" });
        return;
      }
      turnLocked = false;
      if (statusEl) { statusEl.textContent = "YOUR TURN (CRIMSON)"; statusEl.className = "phase-pill phase-go"; }
      paint();
    }

    function handleClick(r, c) {
      if (finished || paused || turnLocked || (r + c) % 2 === 0) return;
      const legal = movesForSide(board, true);
      if (selected) {
        const chosen = legal.find((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
        if (chosen) {
          applyMove(chosen);
          selected = null;
          if (chosen.cap) global.ArcadeSound.bonk();
          else global.ArcadeSound.click();
          const { ai } = countPieces();
          if (ai === 0) {
            finished = true;
            paint();
            ctx.onWin({ stars: 3, summary: "Swept all 12 AI checkers!" });
            return;
          }
          turnLocked = true;
          paint();
          if (statusEl) { statusEl.textContent = "AI THINKING..."; statusEl.className = "phase-pill phase-watch"; }
          later(runAiTurn, 280);
          return;
        }
      }
      if (board[r][c] > 0 && legal.some((m) => m.fr === r && m.fc === c)) {
        selected = [r, c];
        global.ArcadeSound.ui();
        paint();
      } else {
        selected = null;
        paint();
      }
    }

    function start() {
      clearTimers();
      board = Array.from({ length: SIZE }, (_, r) =>
        Array.from({ length: SIZE }, (__, c) => {
          if ((r + c) % 2 === 0) return 0;
          if (r < 3) return -1;
          if (r > 4) return 1;
          return 0;
        })
      );
      selected = null;
      turnLocked = false;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "pieces", label: "Checkers", value: "12 vs 12" },
      ]);

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = "YOUR TURN (CRIMSON)";
      container.appendChild(statusEl);

      const grid = document.createElement("div");
      grid.className = "sp-board";
      grid.style.gridTemplateColumns = "repeat(8, 1fr)";
      grid.style.gap = "1px";
      grid.style.padding = "4px";

      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ck-cell";
          btn.addEventListener("click", () => handleClick(r, c));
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
    id: "checkers-pro",
    title: "Checkers / Draughts",
    category: "Board Strategy",
    group: "board",
    cover: "assets/covers/checkers-pro.svg",
    summary: "Diagonal captures, multi-jumps & King promotions against smart AI.",
    levels: LEVELS,
    mount,
  });
})(window);
