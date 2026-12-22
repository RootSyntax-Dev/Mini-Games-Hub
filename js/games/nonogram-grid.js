(function (global) {
  "use strict";

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function computeClues(line) {
    const res = [];
    let run = 0;
    line.forEach((v) => {
      if (v === 1) run += 1;
      else if (run > 0) { res.push(run); run = 0; }
    });
    if (run > 0) res.push(run);
    return res.length ? res : [0];
  }

  function makeBoard(cfg) {
    const rand = rngFor(cfg.level * 9973 + cfg.size * 31);
    const sol = Array.from({ length: cfg.size }, () => Array(cfg.size).fill(0));
    let filled = 0;
    for (let r = 0; r < cfg.size; r++) {
      for (let c = 0; c < cfg.size; c++) {
        if (rand() < cfg.density) { sol[r][c] = 1; filled += 1; }
      }
    }
    if (filled < cfg.size) {
      for (let i = 0; i < cfg.size; i++) sol[i][i] = 1;
    }
    const rowClues = sol.map((r) => computeClues(r));
    const colClues = Array.from({ length: cfg.size }, (_, c) => computeClues(sol.map((r) => r[c])));
    return { sol, rowClues, colClues };
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 35 ? 7 : level > 20 ? 6 : 5;
    const density = Math.max(0.45, 0.66 - idx * 0.004);
    return {
      level,
      size,
      density,
      objective: `Fill cells matching every row & column number clue on the ${size}x${size} Picross grid.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let puzzle = null;
    let board = [];
    let markMode = false;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let modeBtn = null;

    function checkSolved() {
      const asBits = board.map((r) => r.map((v) => (v === 1 ? 1 : 0)));
      for (let r = 0; r < cfg.size; r++) {
        if (computeClues(asBits[r]).join(",") !== puzzle.rowClues[r].join(",")) return false;
      }
      for (let c = 0; c < cfg.size; c++) {
        const col = asBits.map((row) => row[c]);
        if (computeClues(col).join(",") !== puzzle.colClues[c].join(",")) return false;
      }
      return true;
    }

    function paint() {
      let targetFilled = 0;
      let userFilled = 0;
      for (let r = 0; r < cfg.size; r++) {
        for (let c = 0; c < cfg.size; c++) {
          if (puzzle.sol[r][c] === 1) targetFilled += 1;
          const v = board[r][c];
          if (v === 1) userFilled += 1;
          const el = cellEls[r * cfg.size + c];
          el.className = "ng-cell";
          if (v === 1) { el.classList.add("filled"); el.textContent = ""; }
          else if (v === 2) { el.classList.add("marked"); el.textContent = "×"; }
          else { el.textContent = ""; }
        }
      }
      const matchScore = Math.min(targetFilled, userFilled);
      ctx.updateStat("filled", `${userFilled}/${targetFilled}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(targetFilled > 0 ? matchScore / targetFilled : 0, `${userFilled} / ${targetFilled} Cells`);
      }
      if (!finished && checkSolved()) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: 3, summary: `Decoded ${cfg.size}x${cfg.size} Picross matrix!` });
      }
    }

    function toggleCell(r, c, forceMark) {
      if (finished || paused) return;
      const useMark = forceMark !== undefined ? forceMark : markMode;
      const cur = board[r][c];
      if (useMark) {
        board[r][c] = cur === 2 ? 0 : 2;
        global.ArcadeSound.ui();
      } else {
        board[r][c] = cur === 1 ? 0 : 1;
        global.ArcadeSound.click();
      }
      paint();
    }

    function start() {
      puzzle = makeBoard(cfg);
      board = Array.from({ length: cfg.size }, () => Array(cfg.size).fill(0));
      markMode = false;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      const totalTarget = puzzle.sol.flat().filter((x) => x === 1).length;
      ctx.initStats([
        { key: "filled", label: "Cells", value: `0/${totalTarget}` },
        { key: "grid", label: "Grid", value: `${cfg.size}x${cfg.size}` },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      modeBtn = document.createElement("button");
      modeBtn.type = "button";
      modeBtn.className = "btn btn-ghost btn-sm";
      modeBtn.textContent = "■ Fill Mode";
      modeBtn.addEventListener("click", () => {
        markMode = !markMode;
        modeBtn.textContent = markMode ? "× Mark Blank" : "■ Fill Mode";
        modeBtn.classList.toggle("active", markMode);
        global.ArcadeSound.ui();
      });
      bar.appendChild(modeBtn);
      container.appendChild(bar);

      const grid = document.createElement("div");
      grid.className = "ng-board";
      grid.style.display = "grid";
      grid.style.gridTemplateColumns = `auto repeat(${cfg.size}, 1fr)`;
      grid.style.gap = "3px";

      const corner = document.createElement("div");
      grid.appendChild(corner);
      puzzle.colClues.forEach((cl) => {
        const d = document.createElement("div");
        d.className = "ng-clue ng-col-clue";
        d.innerHTML = cl.join("<br>");
        grid.appendChild(d);
      });

      for (let r = 0; r < cfg.size; r++) {
        const rc = document.createElement("div");
        rc.className = "ng-clue ng-row-clue";
        rc.textContent = puzzle.rowClues[r].join(" ");
        grid.appendChild(rc);
        for (let c = 0; c < cfg.size; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ng-cell";
          btn.addEventListener("click", () => toggleCell(r, c));
          btn.addEventListener("contextmenu", (e) => { e.preventDefault(); toggleCell(r, c, true); });
          cellEls.push(btn);
          grid.appendChild(btn);
        }
      }
      container.appendChild(grid);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        grid.style.width = `${Math.floor(Math.max(220, Math.min(vp.width, vp.height - 64, 360)))}px`;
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
    id: "nonogram-grid",
    title: "Nonogram Picross",
    category: "Logic Grid",
    group: "puzzle",
    cover: "assets/covers/nonogram-grid.svg",
    summary: "Decode row and column clue numbers to uncover pixel matrices cleanly.",
    levels: LEVELS,
    mount,
  });
})(window);
