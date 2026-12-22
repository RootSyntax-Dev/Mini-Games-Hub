(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let rows = 7, cols = 7, mines = 6 + Math.floor(idx / 2);
    if (level > 42) { rows = 10; cols = 10; mines = Math.min(22, 16 + Math.floor((level - 43) / 1.5)); }
    else if (level > 32) { rows = 9; cols = 9; mines = Math.min(18, 12 + Math.floor((level - 33) / 2)); }
    else if (level > 19) { rows = 8; cols = 8; mines = Math.min(14, 9 + Math.floor((level - 20) / 3)); }
    else { mines = Math.min(10, 6 + Math.floor(idx / 3)); }

    return {
      level,
      rows,
      cols,
      mines,
      parSec: rows * cols + mines * 2,
      objective: `Sweep all safe tiles on the ${rows}x${cols} grid (${mines} mines).`,
    };
  });

  function getNeighbors(r, c, rows, cols) {
    const res = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) res.push([nr, nc]);
      }
    }
    return res;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const totalSafe = cfg.rows * cfg.cols - cfg.mines;
    let grid = [];
    let cellEls = [];
    let minesPlaced = false;
    let flagMode = false;
    let finished = false;
    let paused = false;
    let revealedSafe = 0;
    let flagsUsed = 0;
    let seconds = 0;
    let tickId = null;

    function stopTimer() {
      if (tickId !== null) {
        clearInterval(tickId);
        tickId = null;
      }
    }

    function paintCell(r, c) {
      const cell = grid[r][c];
      const el = cellEls[r * cfg.cols + c];
      if (cell.revealed) {
        el.className = cell.mine ? "ms-cell revealed mine" : "ms-cell revealed";
        if (cell.mine) el.textContent = "💣";
        else if (cell.count > 0) {
          el.classList.add(`ms-n${cell.count}`);
          el.textContent = String(cell.count);
        } else el.textContent = "";
      } else if (cell.flagged) {
        el.className = "ms-cell flagged";
        el.textContent = "🚩";
      } else {
        el.className = "ms-cell";
        el.textContent = "";
      }
    }

    function placeMines(safeR, safeC) {
      const safeSet = new Set([`${safeR},${safeC}`]);
      getNeighbors(safeR, safeC, cfg.rows, cfg.cols).forEach(([nr, nc]) => safeSet.add(`${nr},${nc}`));
      const pool = [];
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < cfg.cols; c++) {
          if (!safeSet.has(`${r},${c}`)) pool.push([r, c]);
        }
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (let k = 0; k < cfg.mines; k++) {
        const [mr, mc] = pool[k];
        grid[mr][mc].mine = true;
      }
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < cfg.cols; c++) {
          if (!grid[r][c].mine) {
            grid[r][c].count = getNeighbors(r, c, cfg.rows, cfg.cols).filter(([nr, nc]) => grid[nr][nc].mine).length;
          }
        }
      }
      minesPlaced = true;
      tickId = setInterval(() => {
        if (paused) return;
        seconds += 1;
        ctx.updateStat("time", `${seconds}s`);
      }, 1000);
    }

    function chordReveal(r, c) {
      const cell = grid[r][c];
      if (!cell.revealed || cell.count <= 0) return;
      const neigh = getNeighbors(r, c, cfg.rows, cfg.cols);
      const flaggedNeighbors = neigh.filter(([nr, nc]) => grid[nr][nc].flagged).length;
      if (flaggedNeighbors !== cell.count) return;
      neigh.forEach(([nr, nc]) => {
        if (!grid[nr][nc].revealed && !grid[nr][nc].flagged) reveal(nr, nc);
      });
    }

    function reveal(startR, startC) {
      if (finished || paused) return;
      const cell = grid[startR][startC];
      if (cell.flagged) return;
      if (cell.revealed) {
        chordReveal(startR, startC);
        return;
      }
      if (!minesPlaced) placeMines(startR, startC);

      if (cell.mine) {
        finished = true;
        stopTimer();
        global.ArcadeSound.boom();
        for (let r = 0; r < cfg.rows; r++) {
          for (let c = 0; c < cfg.cols; c++) {
            if (grid[r][c].mine) {
              grid[r][c].revealed = true;
              paintCell(r, c);
            }
          }
        }
        ctx.onFail({ summary: `Hit a mine at ${seconds}s` });
        return;
      }

      const queue = [[startR, startC]];
      while (queue.length > 0) {
        const [r, c] = queue.shift();
        const cur = grid[r][c];
        if (cur.revealed || cur.flagged || cur.mine) continue;
        cur.revealed = true;
        revealedSafe += 1;
        paintCell(r, c);
        if (cur.count === 0) {
          getNeighbors(r, c, cfg.rows, cfg.cols).forEach(([nr, nc]) => {
            if (!grid[nr][nc].revealed && !grid[nr][nc].flagged) queue.push([nr, nc]);
          });
        }
      }
      global.ArcadeSound.click();
      ctx.updateStat("cleared", `${Math.round((revealedSafe / totalSafe) * 100)}%`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(revealedSafe / totalSafe, `${revealedSafe} / ${totalSafe} Cleared`);
      }

      if (revealedSafe === totalSafe) {
        finished = true;
        stopTimer();
        const stars = seconds <= cfg.parSec ? 3 : seconds <= cfg.parSec * 1.5 ? 2 : 1;
        ctx.onWin({ stars, summary: `Swept ${cfg.rows}x${cfg.cols} field in ${seconds}s` });
      }
    }

    function toggleFlag(r, c) {
      if (finished || paused || grid[r][c].revealed) return;
      grid[r][c].flagged = !grid[r][c].flagged;
      flagsUsed += grid[r][c].flagged ? 1 : -1;
      global.ArcadeSound.flag();
      paintCell(r, c);
      ctx.updateStat("mines", String(Math.max(0, cfg.mines - flagsUsed)));
    }

    function start() {
      stopTimer();
      minesPlaced = false;
      flagMode = false;
      finished = false;
      paused = false;
      revealedSafe = 0;
      flagsUsed = 0;
      seconds = 0;
      cellEls = [];
      grid = Array.from({ length: cfg.rows }, () =>
        Array.from({ length: cfg.cols }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }))
      );
      container.innerHTML = "";

      ctx.initStats([
        { key: "mines", label: "Mines", value: String(cfg.mines) },
        { key: "cleared", label: "Safe", value: "0%" },
        { key: "time", label: "Time", value: "0s" },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      const flagBtn = document.createElement("button");
      flagBtn.type = "button";
      flagBtn.className = "btn btn-ghost btn-sm";
      flagBtn.textContent = "🚩 Flag Mode: OFF";
      flagBtn.addEventListener("click", () => {
        flagMode = !flagMode;
        flagBtn.classList.toggle("active", flagMode);
        flagBtn.textContent = flagMode ? "🚩 Flag Mode: ON" : "🚩 Flag Mode: OFF";
        global.ArcadeSound.ui();
      });
      bar.appendChild(flagBtn);
      container.appendChild(bar);

      const board = document.createElement("div");
      board.className = "ms-board";
      board.style.setProperty("--cols", String(cfg.cols));

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 360, height: 440 };
        const maxSide = Math.max(210, Math.min(vp.width, vp.height - 48, cfg.cols * 46));
        board.style.width = `${Math.floor(maxSide)}px`;
      };

      const frag = document.createDocumentFragment();
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < cfg.cols; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ms-cell";
          btn.addEventListener("click", () => (flagMode ? toggleFlag(r, c) : reveal(r, c)));
          btn.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            toggleFlag(r, c);
          });
          cellEls.push(btn);
          frag.appendChild(btn);
        }
      }
      board.appendChild(frag);
      container.appendChild(board);
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
    }

    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: stopTimer,
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "minesweeper",
    title: "Minesweeper",
    category: "Logic",
    group: "puzzle",
    cover: "assets/covers/minesweeper.svg",
    summary: "50 boards from 6x6 to 9x9 with safe first-click and Flag Mode.",
    levels: LEVELS,
    mount,
  });
})(window);
