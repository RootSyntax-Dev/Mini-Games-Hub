(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let size = 4, boxR = 2, boxC = 2, empties = 5 + Math.floor(idx / 2);
    if (level > 25) {
      size = 9; boxR = 3; boxC = 3;
      empties = Math.min(50, 26 + (level - 26));
    } else if (level > 10) {
      size = 6; boxR = 2; boxC = 3;
      empties = Math.min(20, 11 + Math.floor((level - 11) * 0.65));
    } else {
      empties = Math.min(9, 4 + Math.floor(idx * 0.55));
    }
    return {
      level,
      size,
      boxR,
      boxC,
      empties,
      objective: `Solve the unique ${size}x${size} Sudoku grid.`,
    };
  });

  function isValidPlacement(board, size, boxR, boxC, r, c, val) {
    for (let i = 0; i < size; i++) {
      if (board[r][i] === val || board[i][c] === val) return false;
    }
    const sr = Math.floor(r / boxR) * boxR;
    const sc = Math.floor(c / boxC) * boxC;
    for (let dr = 0; dr < boxR; dr++) {
      for (let dc = 0; dc < boxC; dc++) {
        if (board[sr + dr][sc + dc] === val) return false;
      }
    }
    return true;
  }

  function makeSeededRng(seedVal) {
    let s = (seedVal * 2654435761 + 1013904223) >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generateSudoku(cfg) {
    const { size, boxR, boxC, empties, level } = cfg;
    const rng = makeSeededRng(level * 97 + 13);
    const digits = Array.from({ length: size }, (_, i) => i + 1);
    const board = Array.from({ length: size }, () => Array(size).fill(0));

    function shuffledDigits() {
      const a = digits.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function fillBoard() {
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (board[r][c] === 0) {
            for (const val of shuffledDigits()) {
              if (isValidPlacement(board, size, boxR, boxC, r, c, val)) {
                board[r][c] = val;
                if (fillBoard()) return true;
                board[r][c] = 0;
              }
            }
            return false;
          }
        }
      }
      return true;
    }
    fillBoard();
    const solution = board.map((r) => r.slice());
    const puzzle = board.map((r) => r.slice());

    function countSolutions(grid, limit) {
      let bestR = -1, bestC = -1, bestCands = null;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c] === 0) {
            const cands = [];
            for (let v = 1; v <= size; v++) {
              if (isValidPlacement(grid, size, boxR, boxC, r, c, v)) cands.push(v);
            }
            if (!cands.length) return 0;
            if (!bestCands || cands.length < bestCands.length) {
              bestR = r; bestC = c; bestCands = cands;
              if (cands.length === 1) break;
            }
          }
        }
        if (bestCands && bestCands.length === 1) break;
      }
      if (!bestCands) return 1;
      let count = 0;
      for (const v of bestCands) {
        grid[bestR][bestC] = v;
        count += countSolutions(grid, limit - count);
        grid[bestR][bestC] = 0;
        if (count >= limit) break;
      }
      return count;
    }

    const cells = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) cells.push([r, c]);
    }
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    let removed = 0;
    for (const [r, c] of cells) {
      if (removed >= empties) break;
      const backup = puzzle[r][c];
      puzzle[r][c] = 0;
      const copy = puzzle.map((row) => row.slice());
      if (countSolutions(copy, 2) === 1) {
        removed += 1;
      } else {
        puzzle[r][c] = backup;
      }
    }

    return { solution, puzzle };
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let solution = [];
    let puzzle = [];
    let grid = [];
    let notes = [];
    let selected = [0, 0];
    let notesMode = false;
    let hintsUsed = 0;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let notesBtn = null;

    function checkConflict(r, c, val) {
      if (!val) return false;
      for (let i = 0; i < cfg.size; i++) {
        if (i !== c && grid[r][i] === val) return true;
        if (i !== r && grid[i][c] === val) return true;
      }
      const sr = Math.floor(r / cfg.boxR) * cfg.boxR;
      const sc = Math.floor(c / cfg.boxC) * cfg.boxC;
      for (let dr = 0; dr < cfg.boxR; dr++) {
        for (let dc = 0; dc < cfg.boxC; dc++) {
          const rr = sr + dr, cc = sc + dc;
          if ((rr !== r || cc !== c) && grid[rr][cc] === val) return true;
        }
      }
      return false;
    }

    function syncBoard() {
      let emptyCount = 0;
      let conflicts = 0;
      const selVal = grid[selected[0]] ? grid[selected[0]][selected[1]] : 0;

      for (let r = 0; r < cfg.size; r++) {
        for (let c = 0; c < cfg.size; c++) {
          const el = cellEls[r * cfg.size + c];
          const val = grid[r][c];
          const isClue = puzzle[r][c] > 0;
          const isSel = r === selected[0] && c === selected[1];
          const isBad = val > 0 && checkConflict(r, c, val);
          if (val === 0) emptyCount += 1;
          if (isBad) conflicts += 1;

          el.className = "sdk-cell";
          if (isClue) el.classList.add("clue");
          if (isSel) el.classList.add("selected");
          else if (selVal > 0 && val === selVal) el.classList.add("same");
          if (isBad) el.classList.add("conflict");
          if ((c + 1) % cfg.boxC === 0 && c < cfg.size - 1) el.classList.add("box-right");
          if ((r + 1) % cfg.boxR === 0 && r < cfg.size - 1) el.classList.add("box-bottom");

          if (val > 0) {
            el.textContent = String(val);
          } else if (notes[r][c].size > 0) {
            el.textContent = Array.from(notes[r][c]).sort((a, b) => a - b).join(" ");
            el.classList.add("notes-text");
          } else {
            el.textContent = "";
          }
        }
      }
      ctx.updateStat("left", String(emptyCount));
      ctx.updateStat("hints", String(hintsUsed));
      if (typeof ctx.updateProgress === "function") {
        let totalOpen = 0;
        for (let rr = 0; rr < cfg.size; rr++) {
          for (let cc = 0; cc < cfg.size; cc++) if (puzzle[rr][cc] === 0) totalOpen += 1;
        }
        const filled = Math.max(0, totalOpen - emptyCount);
        ctx.updateProgress(totalOpen > 0 ? filled / totalOpen : 1, `${filled} / ${totalOpen} Cells`);
      }

      if (!finished && emptyCount === 0 && conflicts === 0) {
        const solvedExact = grid.every((row, r) => row.every((v, c) => v === solution[r][c]));
        if (solvedExact) {
          finished = true;
          const stars = hintsUsed === 0 ? 3 : hintsUsed <= 2 ? 2 : 1;
          ctx.onWin({ stars, summary: `Solved ${cfg.size}x${cfg.size} Sudoku cleanly` });
        }
      }
    }

    function applyDigit(d) {
      if (finished || paused) return;
      const [r, c] = selected;
      if (puzzle[r][c] > 0) return;

      if (notesMode && d > 0) {
        if (notes[r][c].has(d)) notes[r][c].delete(d);
        else notes[r][c].add(d);
        grid[r][c] = 0;
        global.ArcadeSound.ui();
      } else {
        grid[r][c] = d;
        notes[r][c].clear();
        if (d > 0 && checkConflict(r, c, d)) global.ArcadeSound.oops();
        else global.ArcadeSound.click();
      }
      syncBoard();
    }

    function useSmartHint() {
      if (finished || paused) return;
      const [sr, sc] = selected;
      let target = null;
      if (grid[sr][sc] !== solution[sr][sc]) target = [sr, sc];
      else {
        for (let r = 0; r < cfg.size && !target; r++) {
          for (let c = 0; c < cfg.size; c++) {
            if (grid[r][c] !== solution[r][c]) { target = [r, c]; break; }
          }
        }
      }
      if (!target) return;
      hintsUsed += 1;
      selected = target;
      grid[target[0]][target[1]] = solution[target[0]][target[1]];
      notes[target[0]][target[1]].clear();
      global.ArcadeSound.match();
      syncBoard();
    }

    function onKeyDown(e) {
      if (finished || paused) return;
      const n = Number(e.key);
      if (n >= 1 && n <= cfg.size) { e.preventDefault(); applyDigit(n); }
      else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") { e.preventDefault(); applyDigit(0); }
      else if (e.key === "n" || e.key === "N") {
        notesMode = !notesMode;
        if (notesBtn) {
          notesBtn.classList.toggle("active", notesMode);
          notesBtn.textContent = notesMode ? "✏️ Notes: ON" : "✏️ Notes: OFF";
        }
      } else if (e.key === "ArrowUp") { e.preventDefault(); selected = [(selected[0] + cfg.size - 1) % cfg.size, selected[1]]; syncBoard(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); selected = [(selected[0] + 1) % cfg.size, selected[1]]; syncBoard(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); selected = [selected[0], (selected[1] + cfg.size - 1) % cfg.size]; syncBoard(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); selected = [selected[0], (selected[1] + 1) % cfg.size]; syncBoard(); }
    }

    function start() {
      const gen = generateSudoku(cfg);
      solution = gen.solution;
      puzzle = gen.puzzle;
      grid = puzzle.map((r) => r.slice());
      notes = Array.from({ length: cfg.size }, () => Array.from({ length: cfg.size }, () => new Set()));
      selected = [0, 0];
      notesMode = false;
      hintsUsed = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "left", label: "Open", value: "0" },
        { key: "hints", label: "Hints", value: "0" },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      notesBtn = document.createElement("button");
      notesBtn.type = "button";
      notesBtn.className = "btn btn-ghost btn-sm";
      notesBtn.textContent = "✏️ Notes: OFF";
      notesBtn.addEventListener("click", () => {
        notesMode = !notesMode;
        notesBtn.classList.toggle("active", notesMode);
        notesBtn.textContent = notesMode ? "✏️ Notes: ON" : "✏️ Notes: OFF";
        global.ArcadeSound.ui();
      });

      const hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "btn btn-ghost btn-sm";
      hintBtn.textContent = "💡 Hint";
      hintBtn.addEventListener("click", useSmartHint);

      const clrBtn = document.createElement("button");
      clrBtn.type = "button";
      clrBtn.className = "btn btn-ghost btn-sm";
      clrBtn.textContent = "⌫ Clear";
      clrBtn.addEventListener("click", () => applyDigit(0));

      bar.appendChild(notesBtn);
      bar.appendChild(hintBtn);
      bar.appendChild(clrBtn);
      container.appendChild(bar);

      const board = document.createElement("div");
      board.className = "sdk-board";
      board.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;

      const frag = document.createDocumentFragment();
      for (let r = 0; r < cfg.size; r++) {
        for (let c = 0; c < cfg.size; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "sdk-cell";
          btn.addEventListener("click", () => {
            selected = [r, c];
            syncBoard();
          });
          cellEls.push(btn);
          frag.appendChild(btn);
        }
      }
      board.appendChild(frag);
      container.appendChild(board);

      const numpad = document.createElement("div");
      numpad.className = "sdk-numpad";
      for (let d = 1; d <= cfg.size; d++) {
        const nb = document.createElement("button");
        nb.type = "button";
        nb.className = "sdk-num-btn";
        nb.textContent = String(d);
        nb.addEventListener("click", () => applyDigit(d));
        numpad.appendChild(nb);
      }
      container.appendChild(numpad);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 340, height: 460 };
        const maxSide = Math.max(175, Math.min(vp.width, vp.height - (vp.isLandscape ? 86 : 104), cfg.size >= 9 ? 390 : 340));
        board.style.width = `${Math.floor(maxSide)}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      syncBoard();
    }

    global.addEventListener("keydown", onKeyDown);
    start();

    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      validateLevelBoard: (lvCfg) => {
        const gen = generateSudoku(lvCfg);
        return gen.solution.length === lvCfg.size && gen.puzzle.some((r) => r.includes(0));
      },
      unmount: () => global.removeEventListener("keydown", onKeyDown),
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "sudoku-vault",
    title: "Sudoku Vault",
    category: "Logic Grid",
    group: "puzzle",
    cover: "assets/covers/sudoku-vault.svg",
    summary: "50 unique-solution Sudoku grids (4x4, 6x6 & 9x9) with pencil notes & hints.",
    levels: LEVELS,
    mount,
  });
})(window);
