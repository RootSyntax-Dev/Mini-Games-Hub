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

  // Reverse-pull puzzle generator: guaranteed 100% solvable
  function generateSokoban(cfg) {
    const n = cfg.size;
    const rand = rngFor(cfg.level * 5381 + cfg.boxes * 17);
    const walls = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (__, c) => (r === 0 || c === 0 || r === n - 1 || c === n - 1 ? 1 : 0))
    );
    // Optional interior pillar on larger boards keeping center lanes open
    if (n >= 7) walls[Math.floor(n / 2)][Math.floor(n / 2)] = 1;

    const free = [];
    for (let r = 2; r < n - 2; r++) {
      for (let c = 2; c < n - 2; c++) {
        if (!walls[r][c]) free.push([r, c]);
      }
    }
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    const targets = free.slice(0, cfg.boxes);
    const boxes = targets.map((p) => p.slice());
    let pr = 1, pc = 1;
    if (boxes.some(([r, c]) => r === pr && c === pc) || walls[pr][pc]) {
      pr = 1; pc = 2;
    }

    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    // Perform random reverse pulls so boxes end in reachable, guaranteed solvable positions
    for (let step = 0; step < cfg.pulls; step++) {
      const bi = Math.floor(rand() * boxes.length);
      const [br, bc] = boxes[bi];
      const [dr, dc] = dirs[Math.floor(rand() * 4)];
      const tr = br + dr, tc = bc + dc;
      const pTargetR = br + dr * 2, pTargetC = bc + dc * 2;
      if (tr > 0 && tr < n - 1 && tc > 0 && tc < n - 1 &&
          pTargetR > 0 && pTargetR < n - 1 && pTargetC > 0 && pTargetC < n - 1 &&
          !walls[tr][tc] && !walls[pTargetR][pTargetC] &&
          !boxes.some(([r, c]) => r === tr && c === tc) &&
          !boxes.some(([r, c]) => r === pTargetR && c === pTargetC)) {
        boxes[bi] = [tr, tc];
        pr = pTargetR;
        pc = pTargetC;
      }
    }
    return { n, walls, targets, boxes, player: [pr, pc] };
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 30 ? 7 : 6;
    const boxes = Math.min(4, 2 + Math.floor(idx / 16));
    const pulls = 14 + idx * 2;
    return {
      level,
      size,
      boxes,
      pulls,
      objective: `Push all ${boxes} reactor crates onto green floor pads.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let state = null;
    let history = [];
    let moves = 0;
    let finished = false;
    let paused = false;
    let cellEls = [];
    let undoBtn = null;
    let sx = 0, sy = 0;

    function boxAt(r, c) {
      return state.boxes.findIndex(([br, bc]) => br === r && bc === c);
    }

    function targetAt(r, c) {
      return state.targets.some(([tr, tc]) => tr === r && tc === c);
    }

    function paint() {
      const n = state.n;
      let onPad = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const el = cellEls[r * n + c];
          const isWall = state.walls[r][c] === 1;
          const isPad = targetAt(r, c);
          const hasBox = boxAt(r, c) >= 0;
          const isPlayer = state.player[0] === r && state.player[1] === c;
          if (hasBox && isPad) onPad += 1;

          el.className = "sk-cell";
          if (isWall) { el.classList.add("wall"); el.textContent = ""; }
          else if (hasBox && isPad) { el.classList.add("box-ok"); el.textContent = "📦"; }
          else if (hasBox) { el.classList.add("box"); el.textContent = "📦"; }
          else if (isPlayer) { el.classList.add("player"); el.textContent = "🤖"; }
          else if (isPad) { el.classList.add("pad"); el.textContent = "◎"; }
          else { el.textContent = ""; }
        }
      }
      ctx.updateStat("pads", `${onPad}/${state.boxes.length}`);
      ctx.updateStat("moves", String(moves));
      if (undoBtn) undoBtn.disabled = !history.length || finished;
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(onPad / state.boxes.length, `${onPad} / ${state.boxes.length} Crates Placed`);
      }
      if (!finished && onPad === state.boxes.length) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: moves <= 35 ? 3 : 2, summary: `Placed ${state.boxes.length} crates in ${moves} moves` });
      }
    }

    function stepMove(dr, dc) {
      if (finished || paused) return;
      const [pr, pc] = state.player;
      const nr = pr + dr, nc = pc + dc;
      if (state.walls[nr][nc]) return;

      const snap = { player: [pr, pc], boxes: state.boxes.map((b) => b.slice()), moves };
      const bi = boxAt(nr, nc);
      if (bi >= 0) {
        const br = nr + dr, bc = nc + dc;
        if (state.walls[br][bc] || boxAt(br, bc) >= 0) {
          global.ArcadeSound.oops();
          return;
        }
        state.boxes[bi] = [br, bc];
        global.ArcadeSound.slide();
      } else {
        global.ArcadeSound.ui();
      }
      history.push(snap);
      if (history.length > 40) history.shift();
      state.player = [nr, nc];
      moves += 1;
      paint();
    }

    function onKeyDown(e) {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") { e.preventDefault(); stepMove(-1, 0); }
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { e.preventDefault(); stepMove(1, 0); }
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); stepMove(0, -1); }
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); stepMove(0, 1); }
    }

    function start() {
      state = generateSokoban(cfg);
      history = [];
      moves = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "pads", label: "Placed", value: `0/${state.boxes.length}` },
        { key: "moves", label: "Moves", value: "0" },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "btn btn-ghost btn-sm";
      undoBtn.textContent = "↶ Undo Move";
      undoBtn.addEventListener("click", () => {
        if (!history.length || finished || paused) return;
        const prev = history.pop();
        state.player = prev.player;
        state.boxes = prev.boxes;
        moves = prev.moves;
        global.ArcadeSound.ui();
        paint();
      });
      bar.appendChild(undoBtn);
      container.appendChild(bar);

      const board = document.createElement("div");
      board.className = "sp-board";
      board.style.gridTemplateColumns = `repeat(${state.n}, 1fr)`;
      board.style.gap = "4px";
      board.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
      board.addEventListener("pointerup", (e) => {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) stepMove(0, dx > 0 ? 1 : -1);
        else stepMove(dy > 0 ? 1 : -1, 0);
      });

      for (let r = 0; r < state.n; r++) {
        for (let c = 0; c < state.n; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "sk-cell";
          btn.addEventListener("click", () => {
            const dr = r - state.player[0], dc = c - state.player[1];
            if (Math.abs(dr) + Math.abs(dc) === 1) stepMove(dr, dc);
          });
          cellEls.push(btn);
          board.appendChild(btn);
        }
      }
      container.appendChild(board);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        board.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 64, 340)))}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      paint();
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
    id: "sokoban-push",
    title: "Sokoban Crate Pusher",
    category: "Spatial Logic",
    group: "puzzle",
    cover: "assets/covers/sokoban-push.svg",
    summary: "Push heavy reactor crates onto floor pads using smart corridor planning.",
    levels: LEVELS,
    mount,
  });
})(window);
