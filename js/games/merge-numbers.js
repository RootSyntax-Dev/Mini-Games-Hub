(function (global) {
  "use strict";

  const SIZE = 4;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let target = 128, parMoves = 75;
    if (level > 44) { target = 4096; parMoves = 1550 - (level - 45) * 40; }
    else if (level > 36) { target = 2048; parMoves = 950 - (level - 37) * 30; }
    else if (level > 28) { target = 1024; parMoves = 520 - (level - 29) * 14; }
    else if (level > 19) { target = 512; parMoves = 290 - (level - 20) * 8; }
    else if (level > 11) { target = 256; parMoves = 160 - (level - 12) * 5; }
    else { target = 128; parMoves = 95 - idx * 3; }

    const starterBonus = level >= 18 && level % 3 === 0 ? 4 : 0;
    return {
      level,
      target,
      parMoves: Math.max(20, parMoves),
      starterBonus,
      objective: `Merge matching numbers to forge the ${target} tile (Par ${Math.max(20, parMoves)} moves).`,
    };
  });

  function slideLineLeft(line) {
    const compact = line.filter((v) => v !== 0);
    let gained = 0;
    let maxMerged = 0;
    const mergedIndices = [];
    let writeIdx = 0;
    for (let i = 0; i < compact.length; i++) {
      if (i < compact.length - 1 && compact[i] === compact[i + 1]) {
        compact[i] *= 2;
        gained += compact[i];
        if (compact[i] > maxMerged) maxMerged = compact[i];
        mergedIndices.push(writeIdx);
        compact[i + 1] = 0;
        i += 1;
      }
      writeIdx += 1;
    }
    const merged = compact.filter((v) => v !== 0);
    while (merged.length < SIZE) merged.push(0);
    const changed = merged.some((v, idx) => v !== line[idx]);
    return { line: merged, gained, maxMerged, changed, mergedIndices };
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let grid = [];
    let tileEls = [];
    let prevSnapshot = null;
    let score = 0;
    let moves = 0;
    let finished = false;
    let paused = false;
    let startX = 0;
    let startY = 0;
    let undoBtn = null;
    let progBar = null;

    function addTile() {
      const empty = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (grid[r][c] === 0) empty.push([r, c]);
        }
      }
      if (!empty.length) return null;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      grid[r][c] = Math.random() > 0.1 ? 2 : 4;
      return `${r},${c}`;
    }

    function canMove() {
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (grid[r][c] === 0) return true;
          if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
          if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
        }
      }
      return false;
    }

    function maxTile() {
      let best = 0;
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (grid[r][c] > best) best = grid[r][c];
        }
      }
      return best;
    }

    function syncTiles(popKeys) {
      const popSet = new Set(Array.isArray(popKeys) ? popKeys : popKeys ? [popKeys] : []);
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const val = grid[r][c];
          const el = tileEls[r * SIZE + c];
          const cls = ["mn-tile"];
          if (val > 0) cls.push(val <= 4096 ? `mn-${val}` : "mn-4096");
          if (popSet.has(`${r},${c}`)) cls.push("pop");
          el.className = cls.join(" ");
          el.textContent = val > 0 ? String(val) : "";
        }
      }
      const best = maxTile();
      ctx.updateStat("score", String(score));
      ctx.updateStat("bestTile", `${best}/${cfg.target}`);
      const ratio = Math.min(1, Math.log2(Math.max(2, best)) / Math.log2(cfg.target));
      if (progBar) {
        progBar.style.width = `${Math.round(ratio * 100)}%`;
      }
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(ratio, `Max ${best} / ${cfg.target}`);
      }
      if (undoBtn) undoBtn.disabled = !prevSnapshot || finished;
    }

    function move(dir) {
      if (finished || paused) return;
      const snap = { grid: grid.map((r) => r.slice()), score, moves };
      let anyChanged = false;
      let peakMerge = 0;
      const popKeys = [];

      if (dir === "left" || dir === "right") {
        for (let r = 0; r < SIZE; r++) {
          const src = dir === "right" ? grid[r].slice().reverse() : grid[r].slice();
          const res = slideLineLeft(src);
          if (res.changed) anyChanged = true;
          score += res.gained;
          if (res.maxMerged > peakMerge) peakMerge = res.maxMerged;
          grid[r] = dir === "right" ? res.line.reverse() : res.line;
          res.mergedIndices.forEach((mi) => popKeys.push(`${r},${dir === "right" ? SIZE - 1 - mi : mi}`));
        }
      } else {
        for (let c = 0; c < SIZE; c++) {
          const col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
          const src = dir === "down" ? col.slice().reverse() : col;
          const res = slideLineLeft(src);
          if (res.changed) anyChanged = true;
          score += res.gained;
          if (res.maxMerged > peakMerge) peakMerge = res.maxMerged;
          const outCol = dir === "down" ? res.line.reverse() : res.line;
          for (let r = 0; r < SIZE; r++) grid[r][c] = outCol[r];
          res.mergedIndices.forEach((mi) => popKeys.push(`${dir === "down" ? SIZE - 1 - mi : mi},${c}`));
        }
      }

      if (!anyChanged) return;
      prevSnapshot = snap;
      moves += 1;
      if (peakMerge > 0) global.ArcadeSound.merge(peakMerge);
      else global.ArcadeSound.slide();

      const spawned = addTile();
      if (spawned) popKeys.push(spawned);
      syncTiles(popKeys);

      if (maxTile() >= cfg.target) {
        finished = true;
        const stars = moves <= cfg.parMoves ? 3 : moves <= cfg.parMoves * 1.4 ? 2 : 1;
        ctx.onWin({ stars, summary: `Forged ${cfg.target} tile (${score} pts)` });
      } else if (!canMove()) {
        finished = true;
        ctx.onFail({ summary: `Board locked at ${score} pts` });
      }
    }

    function undoMove() {
      if (!prevSnapshot || finished || paused) return;
      grid = prevSnapshot.grid;
      score = prevSnapshot.score;
      moves = prevSnapshot.moves;
      prevSnapshot = null;
      global.ArcadeSound.ui();
      syncTiles(null);
    }

    function onKeyDown(e) {
      const map = {
        ArrowLeft: "left", a: "left", A: "left",
        ArrowUp: "up", w: "up", W: "up",
        ArrowRight: "right", d: "right", D: "right",
        ArrowDown: "down", s: "down", S: "down",
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      move(dir);
    }

    function start() {
      score = 0;
      moves = 0;
      finished = false;
      paused = false;
      prevSnapshot = null;
      grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
      container.innerHTML = "";
      tileEls = [];

      ctx.initStats([
        { key: "score", label: "Score", value: "0" },
        { key: "bestTile", label: "Goal", value: `2/${cfg.target}` },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "btn btn-ghost btn-sm";
      undoBtn.textContent = "↶ Undo Move";
      undoBtn.disabled = true;
      undoBtn.addEventListener("click", undoMove);

      const track = document.createElement("div");
      track.className = "mini-track";
      progBar = document.createElement("div");
      progBar.className = "mini-fill";
      track.appendChild(progBar);

      bar.appendChild(track);
      bar.appendChild(undoBtn);
      container.appendChild(bar);

      const stage = document.createElement("div");
      stage.className = "arcade-stage";

      const boardEl = document.createElement("div");
      boardEl.className = "mn-board";
      boardEl.addEventListener("pointerdown", (e) => { startX = e.clientX; startY = e.clientY; });
      boardEl.addEventListener("pointerup", (e) => {
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      });

      const frag = document.createDocumentFragment();
      for (let i = 0; i < SIZE * SIZE; i++) {
        const tile = document.createElement("div");
        tile.className = "mn-tile";
        tileEls.push(tile);
        frag.appendChild(tile);
      }
      boardEl.appendChild(frag);
      stage.appendChild(boardEl);

      const dpad = document.createElement("div");
      dpad.className = "dpad";
      [
        { label: "", dir: null }, { label: "↑", dir: "up" }, { label: "", dir: null },
        { label: "←", dir: "left" }, { label: "↓", dir: "down" }, { label: "→", dir: "right" },
      ].forEach((item) => {
        if (!item.dir) dpad.appendChild(document.createElement("span"));
        else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = item.label;
          btn.setAttribute("aria-label", `Slide ${item.dir}`);
          btn.addEventListener("click", () => move(item.dir));
          dpad.appendChild(btn);
        }
      });
      stage.appendChild(dpad);
      container.appendChild(stage);

      function fitBoard() {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 344, height: 480, isLandscape: false };
        const dpadShown = Boolean(global.document && global.document.body && global.document.body.classList.contains("show-dpad"));
        let availSide;
        if (!dpadShown) {
          availSide = Math.min(vp.width, vp.height - 48);
        } else {
          availSide = vp.isLandscape
            ? Math.min(vp.width - 172, vp.height - 46)
            : Math.min(vp.width, vp.height - 154);
        }
        const side = Math.max(200, Math.min(400, Math.floor(availSide)));
        boardEl.style.width = `${side}px`;
      }

      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);

      addTile();
      const k = addTile();
      if (cfg.starterBonus > 0) {
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            if (grid[r][c] === 0 && (r === 0 || r === 3) && (c === 0 || c === 3)) {
              grid[r][c] = cfg.starterBonus;
              break;
            }
          }
          if (grid.flat().includes(cfg.starterBonus)) break;
        }
      }
      syncTiles(k);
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
    id: "merge-numbers",
    title: "2048 Merge",
    category: "Math Merge",
    group: "puzzle",
    cover: "assets/covers/merge-numbers.svg",
    summary: "50 stages scaling from 64 up to 4096 with Undo, swipe & merge bursts.",
    levels: LEVELS,
    mount,
  });
})(window);
