(function (global) {
  "use strict";

  const COLS = 10;
  const ROWS = 20;
  const CELL = 18;
  const BOARD_W = COLS * CELL; // 180
  const BOARD_H = ROWS * CELL; // 360
  const SIDE_W = 86;
  const W = BOARD_W + SIDE_W + 18; // 284
  const H = BOARD_H + 16; // 376

  const PIECES = [
    { id: "I", color: "#38bdf8", mat: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
    { id: "O", color: "#eab308", mat: [[1,1],[1,1]] },
    { id: "T", color: "#a855f7", mat: [[0,1,0],[1,1,1],[0,0,0]] },
    { id: "S", color: "#22c55e", mat: [[0,1,1],[1,1,0],[0,0,0]] },
    { id: "Z", color: "#e11d48", mat: [[1,1,0],[0,1,1],[0,0,0]] },
    { id: "J", color: "#6366f1", mat: [[1,0,0],[1,1,1],[0,0,0]] },
    { id: "L", color: "#f97316", mat: [[0,0,1],[1,1,1],[0,0,0]] },
  ];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalLines = Math.min(30, 8 + Math.floor(idx * 0.45));
    const dropMs = Math.max(185, 640 - idx * 9);
    const junkRows = level <= 14 ? 0 : Math.min(6, 1 + Math.floor((level - 15) / 7));
    return {
      level,
      goalLines,
      dropMs,
      junkRows,
      objective: `Clear ${goalLines} line${goalLines === 1 ? "" : "s"}${junkRows > 0 ? ` (${junkRows} starter obstacle rows)` : ""}.`,
    };
  });

  function rotateMat(m) {
    const n = m.length;
    const res = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) res[c][n - 1 - r] = m[r][c];
    }
    return res;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let board = [];
    let active = null;
    let nextPiece = null;
    let holdPiece = null;
    let holdLocked = false;
    let linesCleared = 0;
    let score = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let dropAcc = 0;
    let canvasCtx = null;
    let bag = [];
    let pDown = null;

    function refillBag() {
      bag = PIECES.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }

    function takePiece() {
      if (!bag.length) refillBag();
      const p = PIECES[bag.pop()];
      return { id: p.id, color: p.color, mat: p.mat.map((r) => r.slice()) };
    }

    function collides(mat, px, py) {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const x = px + c;
          const y = py + r;
          if (x < 0 || x >= COLS || y >= ROWS) return true;
          if (y >= 0 && board[y][x]) return true;
        }
      }
      return false;
    }

    function spawnPiece(fromHold) {
      const base = fromHold || nextPiece || takePiece();
      if (!fromHold) nextPiece = takePiece();
      active = {
        id: base.id,
        color: base.color,
        mat: base.mat.map((r) => r.slice()),
        x: Math.floor((COLS - base.mat[0].length) / 2),
        y: -1,
      };
      if (collides(active.mat, active.x, active.y + 1)) {
        if (collides(active.mat, active.x, active.y)) {
          running = false;
          global.ArcadeSound.boom();
          draw();
          ctx.onFail({ summary: `Stack topped out (${linesCleared}/${cfg.goalLines} lines)` });
        }
      }
    }

    function moveH(dx) {
      if (!running || paused || !active) return false;
      if (!collides(active.mat, active.x + dx, active.y)) {
        active.x += dx;
        global.ArcadeSound.ui();
        draw();
        return true;
      }
      return false;
    }

    function rotateActive() {
      if (!running || paused || !active) return;
      const rot = rotateMat(active.mat);
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collides(rot, active.x + kick, active.y)) {
          active.mat = rot;
          active.x += kick;
          global.ArcadeSound.flip();
          draw();
          return;
        }
      }
    }

    function lockPiece() {
      if (!active) return;
      for (let r = 0; r < active.mat.length; r++) {
        for (let c = 0; c < active.mat[r].length; c++) {
          if (!active.mat[r][c]) continue;
          const by = active.y + r;
          const bx = active.x + c;
          if (by < 0) {
            running = false;
            global.ArcadeSound.boom();
            draw();
            ctx.onFail({ summary: `Topped out at ${linesCleared}/${cfg.goalLines} lines` });
            return;
          }
          board[by][bx] = active.color;
        }
      }

      let clearedNow = 0;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every((cell) => cell !== null)) {
          board.splice(r, 1);
          board.unshift(Array(COLS).fill(null));
          clearedNow += 1;
          r += 1;
        }
      }

      if (clearedNow > 0) {
        linesCleared += clearedNow;
        score += [0, 100, 300, 500, 800][clearedNow] || clearedNow * 250;
        global.ArcadeSound.match();
        ctx.updateStat("lines", `${Math.min(cfg.goalLines, linesCleared)}/${cfg.goalLines}`);
        ctx.updateStat("score", String(score));
        if (typeof ctx.updateProgress === "function") {
          ctx.updateProgress(linesCleared / cfg.goalLines, `${Math.min(cfg.goalLines, linesCleared)} / ${cfg.goalLines} Lines`);
        }
        if (linesCleared >= cfg.goalLines) {
          running = false;
          draw();
          const stars = score >= cfg.goalLines * 140 ? 3 : score >= cfg.goalLines * 90 ? 2 : 1;
          ctx.onWin({ stars, summary: `Cleared ${linesCleared} lines (${score} pts)` });
          return;
        }
      } else {
        global.ArcadeSound.slide();
      }
      holdLocked = false;
      spawnPiece(null);
      draw();
    }

    function softDrop() {
      if (!running || paused || !active) return false;
      if (!collides(active.mat, active.x, active.y + 1)) {
        active.y += 1;
        dropAcc = 0;
        draw();
        return true;
      }
      lockPiece();
      return false;
    }

    function hardDrop() {
      if (!running || paused || !active) return;
      let dist = 0;
      while (!collides(active.mat, active.x, active.y + 1)) {
        active.y += 1;
        dist += 1;
      }
      score += dist * 2;
      ctx.updateStat("score", String(score));
      lockPiece();
    }

    function holdSwap() {
      if (!running || paused || !active || holdLocked) return;
      const cur = { id: active.id, color: active.color, mat: PIECES.find((p) => p.id === active.id).mat.map((r) => r.slice()) };
      holdLocked = true;
      global.ArcadeSound.click();
      if (holdPiece) {
        const prev = holdPiece;
        holdPiece = cur;
        spawnPiece(prev);
      } else {
        holdPiece = cur;
        spawnPiece(null);
      }
      draw();
    }

    function drawMiniPiece(piece, ox, oy, label) {
      canvasCtx.fillStyle = "#111520";
      canvasCtx.fillRect(ox, oy, SIDE_W - 8, 76);
      canvasCtx.strokeStyle = "#252c3f";
      canvasCtx.lineWidth = 1;
      canvasCtx.strokeRect(ox, oy, SIDE_W - 8, 76);
      canvasCtx.fillStyle = "#8b94a8";
      canvasCtx.font = "700 9px Segoe UI, sans-serif";
      canvasCtx.textAlign = "center";
      canvasCtx.fillText(label, ox + (SIDE_W - 8) / 2, oy + 13);
      if (!piece) return;
      const sz = 12;
      const pw = piece.mat[0].length * sz;
      const ph = piece.mat.length * sz;
      const sx = ox + ((SIDE_W - 8) - pw) / 2;
      const sy = oy + 20 + (48 - ph) / 2;
      canvasCtx.fillStyle = piece.color;
      for (let r = 0; r < piece.mat.length; r++) {
        for (let c = 0; c < piece.mat[r].length; c++) {
          if (piece.mat[r][c]) canvasCtx.fillRect(sx + c * sz, sy + r * sz, sz - 1.5, sz - 1.5);
        }
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#0a0c10";
      canvasCtx.fillRect(0, 0, W, H);

      const bx = 8, by = 8;
      canvasCtx.fillStyle = "#0f131c";
      canvasCtx.fillRect(bx, by, BOARD_W, BOARD_H);
      canvasCtx.strokeStyle = "#262e42";
      canvasCtx.lineWidth = 1.5;
      canvasCtx.strokeRect(bx, by, BOARD_W, BOARD_H);

      canvasCtx.strokeStyle = "rgba(255,255,255,0.03)";
      canvasCtx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        canvasCtx.beginPath(); canvasCtx.moveTo(bx + c * CELL, by); canvasCtx.lineTo(bx + c * CELL, by + BOARD_H); canvasCtx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        canvasCtx.beginPath(); canvasCtx.moveTo(bx, by + r * CELL); canvasCtx.lineTo(bx + BOARD_W, by + r * CELL); canvasCtx.stroke();
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c]) {
            canvasCtx.fillStyle = board[r][c];
            canvasCtx.fillRect(bx + c * CELL + 1, by + r * CELL + 1, CELL - 2, CELL - 2);
          }
        }
      }

      if (active) {
        let ghostY = active.y;
        while (!collides(active.mat, active.x, ghostY + 1)) ghostY += 1;
        canvasCtx.strokeStyle = active.color;
        canvasCtx.globalAlpha = 0.35;
        for (let r = 0; r < active.mat.length; r++) {
          for (let c = 0; c < active.mat[r].length; c++) {
            if (active.mat[r][c] && ghostY + r >= 0) {
              canvasCtx.strokeRect(bx + (active.x + c) * CELL + 1.5, by + (ghostY + r) * CELL + 1.5, CELL - 3, CELL - 3);
            }
          }
        }
        canvasCtx.globalAlpha = 1;

        canvasCtx.fillStyle = active.color;
        for (let r = 0; r < active.mat.length; r++) {
          for (let c = 0; c < active.mat[r].length; c++) {
            if (active.mat[r][c] && active.y + r >= 0) {
              canvasCtx.fillRect(bx + (active.x + c) * CELL + 1, by + (active.y + r) * CELL + 1, CELL - 2, CELL - 2);
            }
          }
        }
      }

      const sx = bx + BOARD_W + 10;
      drawMiniPiece(nextPiece, sx, by, "NEXT");
      drawMiniPiece(holdPiece, sx, by + 86, "HOLD");
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dtMs = Math.min(80, Math.max(0, ts - lastTs));
      lastTs = ts;
      if (!paused) {
        dropAcc += dtMs;
        if (dropAcc >= cfg.dropMs) {
          dropAcc = 0;
          softDrop();
        }
      }
      if (running) rafId = global.requestAnimationFrame(loop);
    }

    function onKeyDown(e) {
      if (!running || paused) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); moveH(-1); }
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); moveH(1); }
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") { e.preventDefault(); rotateActive(); }
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { e.preventDefault(); softDrop(); }
      else if (e.key === " ") { e.preventDefault(); hardDrop(); }
      else if (e.key === "c" || e.key === "C" || e.key === "Shift") { e.preventDefault(); holdSwap(); }
      else if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        if (typeof ctx.requestPause === "function") ctx.requestPause();
      }
    }

    function stopLoop() {
      running = false;
      if (rafId !== null) { global.cancelAnimationFrame(rafId); rafId = null; }
    }

    function start() {
      stopLoop();
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      for (let r = ROWS - cfg.junkRows; r < ROWS; r++) {
        const hole = Math.floor(Math.random() * COLS);
        for (let c = 0; c < COLS; c++) {
          if (c !== hole && Math.random() < 0.72) board[r][c] = "#334155";
        }
      }
      bag = [];
      holdPiece = null;
      holdLocked = false;
      linesCleared = 0;
      score = 0;
      running = true;
      paused = false;
      lastTs = 0;
      dropAcc = 0;
      nextPiece = takePiece();
      spawnPiece(null);
      container.innerHTML = "";

      ctx.initStats([
        { key: "lines", label: "Lines", value: `0/${cfg.goalLines}` },
        { key: "score", label: "Score", value: "0" },
      ]);

      const stage = document.createElement("div");
      stage.className = "arcade-stage";

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", (e) => {
        pDown = { x: e.clientX, y: e.clientY, lastStepX: e.clientX, moved: false };
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!pDown || paused || !running) return;
        const stepX = e.clientX - pDown.lastStepX;
        if (Math.abs(stepX) >= 24) {
          pDown.moved = true;
          pDown.lastStepX = e.clientX;
          moveH(stepX > 0 ? 1 : -1);
        }
      });
      canvas.addEventListener("pointerup", (e) => {
        if (!pDown || paused || !running) { pDown = null; return; }
        const dx = e.clientX - pDown.x;
        const dy = e.clientY - pDown.y;
        const moved = pDown.moved;
        pDown = null;
        if (dy > 48 && Math.abs(dy) > Math.abs(dx)) {
          hardDrop();
        } else if (!moved && Math.hypot(dx, dy) < 16) {
          rotateActive();
        }
      });

      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) {
        container.innerHTML = `<div class="view-sub">Canvas unavailable in this browser context.</div>`;
        return;
      }

      function fitCanvas() {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 340, height: 460, isLandscape: false };
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        const availW = vp.isLandscape ? vp.width - 140 : vp.width;
        const availH = vp.isLandscape ? vp.height - 42 : vp.height - 52;
        const scale = Math.min(availW / W, availH / H);
        const dispW = Math.max(vp.isLandscape ? 148 : 190, Math.min(360, Math.floor(W * scale)));
        const dispH = Math.floor((dispW * H) / W);
        canvas.style.width = `${dispW}px`;
        canvas.style.height = `${dispH}px`;
        canvas.width = Math.round(dispW * dpr);
        canvas.height = Math.round(dispH * dpr);
        if (typeof canvasCtx.setTransform === "function") {
          canvasCtx.setTransform((dispW * dpr) / W, 0, 0, (dispH * dpr) / H, 0, 0);
        }
        draw();
      }

      stage.appendChild(canvas);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      [
        { label: "Hold", act: holdSwap },
        { label: "↻ Rotate", act: rotateActive },
        { label: "⬇ Drop", act: hardDrop },
      ].forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-ghost btn-sm";
        btn.textContent = b.label;
        btn.addEventListener("click", b.act);
        bar.appendChild(btn);
      });
      stage.appendChild(bar);
      container.appendChild(stage);

      fitCanvas();
      if (typeof ctx.onResize === "function") ctx.onResize(fitCanvas);
      if (typeof global.requestAnimationFrame === "function") {
        rafId = global.requestAnimationFrame(loop);
      }
    }

    global.addEventListener("keydown", onKeyDown);
    start();

    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; lastTs = 0; },
      unmount: () => {
        stopLoop();
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "block-drop",
    title: "Block Drop",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/block-drop.svg",
    summary: "50 falling-block stages with ghost preview, Hold slot, hard drop & combos.",
    levels: LEVELS,
    mount,
  });
})(window);
