(function (global) {
  "use strict";

  const WORD_GROUPS = [
    ["STAR", "MARS", "MOON", "NOVA"],
    ["CODE", "BYTE", "DATA", "CHIP"],
    ["FIRE", "WIND", "RAIN", "SNOW"],
    ["LION", "WOLF", "BEAR", "HAWK"],
    ["GOLD", "RUBY", "JADE", "ONYX"],
    ["LASER", "PULSE", "ORBIT", "COMET"],
    ["QUEST", "CROWN", "SWORD", "SHIELD"],
    ["CYBER", "NEON", "PIXEL", "GRID"],
  ];

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeWordSearch(cfg) {
    const rand = rngFor(cfg.level * 5003 + cfg.size * 19);
    const n = cfg.size;
    const grid = Array.from({ length: n }, () => Array(n).fill(""));
    const placed = [];
    const dirs = [[0, 1], [1, 0], [1, 1]];

    cfg.words.forEach((word) => {
      for (let attempt = 0; attempt < 60; attempt++) {
        const [dr, dc] = dirs[Math.floor(rand() * dirs.length)];
        const r0 = Math.floor(rand() * (n - dr * (word.length - 1)));
        const c0 = Math.floor(rand() * (n - dc * (word.length - 1)));
        let ok = true;
        for (let k = 0; k < word.length; k++) {
          const ch = grid[r0 + dr * k][c0 + dc * k];
          if (ch !== "" && ch !== word[k]) { ok = false; break; }
        }
        if (ok) {
          const coords = [];
          for (let k = 0; k < word.length; k++) {
            grid[r0 + dr * k][c0 + dc * k] = word[k];
            coords.push(`${r0 + dr * k},${c0 + dc * k}`);
          }
          placed.push({ word, coords });
          break;
        }
      }
    });

    const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!grid[r][c]) grid[r][c] = alpha[Math.floor(rand() * alpha.length)];
      }
    }
    return { n, grid, placed };
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 25 ? 8 : 7;
    const words = WORD_GROUPS[idx % WORD_GROUPS.length].slice();
    return {
      level,
      size,
      words,
      objective: `Find all ${words.length} hidden words across rows, columns & diagonals.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let puzzle = null;
    let foundWords = new Set();
    let foundCells = new Set();
    let anchor = null;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let chipsWrap = null;

    function paint() {
      const n = puzzle.n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const el = cellEls[r * n + c];
          const k = `${r},${c}`;
          const isAnc = anchor && anchor[0] === r && anchor[1] === c;
          el.className = `ws-cell${foundCells.has(k) ? " found" : ""}${isAnc ? " sel" : ""}`;
          el.textContent = puzzle.grid[r][c];
        }
      }
      chipsWrap.innerHTML = "";
      puzzle.placed.forEach((p) => {
        const span = document.createElement("span");
        span.className = `phase-pill${foundWords.has(p.word) ? " phase-go" : ""}`;
        span.textContent = p.word;
        chipsWrap.appendChild(span);
      });
      ctx.updateStat("words", `${foundWords.size}/${puzzle.placed.length}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(foundWords.size / puzzle.placed.length, `${foundWords.size} / ${puzzle.placed.length} Words`);
      }
      if (!finished && foundWords.size >= puzzle.placed.length) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: 3, summary: `Found all ${puzzle.placed.length} hidden words!` });
      }
    }

    function tapCell(r, c) {
      if (finished || paused) return;
      if (!anchor) {
        anchor = [r, c];
        global.ArcadeSound.ui();
        paint();
        return;
      }
      const [r1, c1] = anchor;
      anchor = null;
      const dr = Math.sign(r - r1), dc = Math.sign(c - c1);
      const lenR = Math.abs(r - r1), lenC = Math.abs(c - c1);
      if ((lenR === 0 && lenC === 0) || (lenR !== 0 && lenC !== 0 && lenR !== lenC)) {
        global.ArcadeSound.oops();
        paint();
        return;
      }
      const steps = Math.max(lenR, lenC);
      let wordStr = "";
      const coords = [];
      for (let k = 0; k <= steps; k++) {
        const rr = r1 + dr * k, cc = c1 + dc * k;
        wordStr += puzzle.grid[rr][cc];
        coords.push(`${rr},${cc}`);
      }
      const rev = wordStr.split("").reverse().join("");
      const match = puzzle.placed.find((p) => !foundWords.has(p.word) && (p.word === wordStr || p.word === rev));
      if (match) {
        foundWords.add(match.word);
        coords.forEach((k) => foundCells.add(k));
        global.ArcadeSound.score();
      } else {
        global.ArcadeSound.oops();
      }
      paint();
    }

    function start() {
      puzzle = makeWordSearch(cfg);
      foundWords = new Set();
      foundCells = new Set();
      anchor = null;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "words", label: "Found", value: `0/${puzzle.placed.length}` },
      ]);

      chipsWrap = document.createElement("div");
      chipsWrap.className = "ingame-bar";
      container.appendChild(chipsWrap);

      const grid = document.createElement("div");
      grid.className = "sp-board";
      grid.style.gridTemplateColumns = `repeat(${puzzle.n}, 1fr)`;
      grid.style.gap = "3px";
      for (let r = 0; r < puzzle.n; r++) {
        for (let c = 0; c < puzzle.n; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ws-cell";
          btn.addEventListener("click", () => tapCell(r, c));
          cellEls.push(btn);
          grid.appendChild(btn);
        }
      }
      container.appendChild(grid);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        grid.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 64, 340)))}px`;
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
    id: "word-search",
    title: "Word Search Matrix",
    category: "Word Search",
    group: "memory",
    cover: "assets/covers/word-search.svg",
    summary: "Tap start and end letters horizontally, vertically & diagonally to spot words.",
    levels: LEVELS,
    mount,
  });
})(window);
