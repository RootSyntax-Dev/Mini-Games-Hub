(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let size = 3, scrambleSteps = 10 + idx * 3, par = 10 + idx * 2;
    if (level > 34) {
      size = 5;
      scrambleSteps = 45 + (level - 35) * 6;
      par = 55 + (level - 35) * 5;
    } else if (level > 12) {
      size = 4;
      scrambleSteps = 22 + (level - 13) * 3;
      par = 24 + (level - 13) * 3;
    }
    return {
      level,
      size,
      scrambleSteps,
      par,
      objective: `Order tiles 1–${size * size - 1} on a ${size}x${size} grid.`,
    };
  });

  function isSolved(tiles) {
    for (let i = 0; i < tiles.length - 1; i++) {
      if (tiles[i] !== i + 1) return false;
    }
    return tiles[tiles.length - 1] === 0;
  }

  function isSolvableBoard(tiles, size) {
    let inversions = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] === 0) continue;
      for (let j = i + 1; j < tiles.length; j++) {
        if (tiles[j] !== 0 && tiles[i] > tiles[j]) inversions += 1;
      }
    }
    if (size % 2 === 1) return inversions % 2 === 0;
    const emptyIdx = tiles.indexOf(0);
    const blankRowFromBottom = size - Math.floor(emptyIdx / size);
    return (inversions + blankRowFromBottom) % 2 === 1;
  }

  function makeSolvableScramble(size, steps) {
    const total = size * size;
    const tiles = Array.from({ length: total }, (_, i) => (i + 1) % total);
    let emptyIdx = total - 1;
    let prevIdx = -1;

    for (let s = 0; s < steps; s++) {
      const er = Math.floor(emptyIdx / size), ec = emptyIdx % size;
      const options = [];
      if (er > 0) options.push((er - 1) * size + ec);
      if (er < size - 1) options.push((er + 1) * size + ec);
      if (ec > 0) options.push(er * size + (ec - 1));
      if (ec < size - 1) options.push(er * size + (ec + 1));

      const filtered = options.filter((o) => o !== prevIdx);
      const pick = filtered[Math.floor(Math.random() * filtered.length)] || options[0];
      [tiles[emptyIdx], tiles[pick]] = [tiles[pick], tiles[emptyIdx]];
      prevIdx = emptyIdx;
      emptyIdx = pick;
    }
    if (isSolved(tiles) || !isSolvableBoard(tiles, size)) {
      return makeSolvableScramble(size, steps + 5);
    }
    return tiles;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const size = cfg.size;
    let tiles = [];
    let tileEls = [];
    let moves = 0;
    let hintsUsed = 0;
    let hintTileIdx = -1;
    let won = false;
    let paused = false;

    function manhattanScore(arr) {
      let dist = 0;
      for (let i = 0; i < arr.length; i++) {
        const val = arr[i];
        if (val === 0) continue;
        const goalIdx = val - 1;
        dist += Math.abs(Math.floor(i / size) - Math.floor(goalIdx / size)) + Math.abs((i % size) - (goalIdx % size));
      }
      return dist;
    }

    function showHint() {
      if (won || paused) return;
      const emptyIdx = tiles.indexOf(0);
      const er = Math.floor(emptyIdx / size), ec = emptyIdx % size;
      let bestIdx = -1;
      let bestScore = Infinity;
      const candidates = [];
      for (let i = 0; i < tiles.length; i++) {
        const r = Math.floor(i / size), c = i % size;
        if ((r === er || c === ec) && i !== emptyIdx) candidates.push(i);
      }
      candidates.forEach((cand) => {
        const copy = tiles.slice();
        const step = Math.floor(cand / size) === er ? (cand < emptyIdx ? -1 : 1) : (cand < emptyIdx ? -size : size);
        let cur = emptyIdx;
        while (cur !== cand) {
          const nxt = cur + step;
          [copy[cur], copy[nxt]] = [copy[nxt], copy[cur]];
          cur = nxt;
        }
        const sc = manhattanScore(copy);
        if (sc < bestScore) { bestScore = sc; bestIdx = cand; }
      });
      if (bestIdx >= 0) {
        hintsUsed += 1;
        hintTileIdx = bestIdx;
        global.ArcadeSound.ui();
        syncBoard();
      }
    }

    function syncBoard() {
      let aligned = 0;
      tiles.forEach((val, idx) => {
        const el = tileEls[idx];
        if (val === 0) {
          el.className = "sp-tile empty";
          el.textContent = "";
          el.disabled = true;
        } else {
          const ok = val === idx + 1;
          if (ok) aligned += 1;
          el.className = `sp-tile${ok ? " correct" : ""}${idx === hintTileIdx ? " hinted" : ""}`;
          el.textContent = String(val);
          el.disabled = false;
        }
      });
      ctx.updateStat("moves", String(moves));
      ctx.updateStat("aligned", `${aligned}/${size * size - 1}`);
    }

    function trySlide(idx) {
      if (won || paused) return;
      hintTileIdx = -1;
      const emptyIdx = tiles.indexOf(0);
      const r1 = Math.floor(idx / size), c1 = idx % size;
      const r2 = Math.floor(emptyIdx / size), c2 = emptyIdx % size;
      if (r1 !== r2 && c1 !== c2) return;
      if (idx === emptyIdx) return;

      const step = r1 === r2 ? (c1 < c2 ? -1 : 1) : (r1 < r2 ? -size : size);
      let cur = emptyIdx;
      while (cur !== idx) {
        const next = cur + step;
        [tiles[cur], tiles[next]] = [tiles[next], tiles[cur]];
        cur = next;
      }

      moves += 1;
      global.ArcadeSound.slide();
      syncBoard();

      if (isSolved(tiles)) {
        won = true;
        const stars = moves <= cfg.par && hintsUsed <= 1 ? 3 : moves <= cfg.par * 1.5 ? 2 : 1;
        ctx.onWin({ stars, summary: `Ordered ${size}x${size} in ${moves} moves` });
      }
    }

    function onKeyDown(e) {
      if (won || paused) return;
      const emptyIdx = tiles.indexOf(0);
      const er = Math.floor(emptyIdx / size), ec = emptyIdx % size;
      let target = -1;
      if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && er < size - 1) target = (er + 1) * size + ec;
      else if ((e.key === "ArrowDown" || e.key === "s" || e.key === "S") && er > 0) target = (er - 1) * size + ec;
      else if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && ec < size - 1) target = er * size + (ec + 1);
      else if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && ec > 0) target = er * size + (ec - 1);
      if (target >= 0) {
        e.preventDefault();
        trySlide(target);
      }
    }

    function start() {
      moves = 0;
      hintsUsed = 0;
      hintTileIdx = -1;
      won = false;
      paused = false;
      tiles = makeSolvableScramble(size, cfg.scrambleSteps);
      tileEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "moves", label: "Moves", value: "0" },
        { key: "aligned", label: "Aligned", value: `0/${size * size - 1}` },
        { key: "par", label: "Par", value: String(cfg.par) },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      const hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "btn btn-ghost btn-sm";
      hintBtn.textContent = "💡 Next Tile Hint";
      hintBtn.addEventListener("click", showHint);
      bar.appendChild(hintBtn);
      container.appendChild(bar);

      const board = document.createElement("div");
      board.className = "sp-board";
      board.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

      const frag = document.createDocumentFragment();
      for (let i = 0; i < size * size; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sp-tile";
        btn.addEventListener("click", () => trySlide(i));
        tileEls.push(btn);
        frag.appendChild(btn);
      }
      board.appendChild(frag);
      container.appendChild(board);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 350, height: 420 };
        const side = Math.max(200, Math.min(vp.width, vp.height - 48, 400));
        board.style.width = `${Math.floor(side)}px`;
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
      unmount: () => global.removeEventListener("keydown", onKeyDown),
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "sliding-puzzle",
    title: "Tile Slider",
    category: "Spatial",
    group: "arcade",
    cover: "assets/covers/sliding-puzzle.svg",
    summary: "50 guaranteed-solvable 3x3, 4x4 & 5x5 grids with multi-tile row/column sliding.",
    levels: LEVELS,
    mount,
  });
})(window);
