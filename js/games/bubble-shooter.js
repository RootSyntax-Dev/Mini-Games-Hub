(function (global) {
  "use strict";

  const W = 340;
  const H = 410;
  const COLS = 9;
  const R = 16;
  const PALETTE = ["#e11d48", "#38bdf8", "#22c55e", "#eab308", "#a855f7", "#f97316"];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const colors = level >= 35 ? 6 : level >= 16 ? 5 : 4;
    const rows = Math.min(6, 3 + Math.floor(idx / 12));
    const goalPops = Math.min(48, 16 + Math.floor(idx * 0.65));
    const shotsBeforeDrop = Math.max(4, 8 - Math.floor(idx / 14));
    return {
      level,
      colors,
      rows,
      goalPops,
      shotsBeforeDrop,
      objective: `Pop ${goalPops} matching plasma bubbles (3+ chains) before reaching bottom.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let grid = [];
    let aimAngle = -Math.PI / 2;
    let activeColors = [];
    let curColor = 0;
    let nextColor = 1;
    let flying = null;
    let popped = 0;
    let shotsSinceDrop = 0;
    let dropOffset = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;

    function cellPos(r, c) {
      const offset = r % 2 === 1 ? R : 0;
      return { x: 24 + c * (R * 2) + offset, y: 26 + dropOffset + r * (R * 1.76) };
    }

    function neighbors(r, c) {
      const parity = r % 2;
      const dirs = parity === 0
        ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
        : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
      return dirs.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nr < 12 && nc >= 0 && nc < (nr % 2 === 1 ? COLS - 1 : COLS));
    }

    function pickColor() {
      return activeColors[Math.floor(Math.random() * activeColors.length)];
    }

    function snapAndResolve(fx, fy, col) {
      let bestR = 0, bestC = 0, bestD = Infinity;
      for (let r = 0; r < 11; r++) {
        const maxC = r % 2 === 1 ? COLS - 1 : COLS;
        for (let c = 0; c < maxC; c++) {
          if (grid[r][c] !== -1) continue;
          const p = cellPos(r, c);
          const d = Math.hypot(fx - p.x, fy - p.y);
          if (d < bestD) { bestD = d; bestR = r; bestC = c; }
        }
      }
      grid[bestR][bestC] = col;

      // BFS same-color cluster
      const q = [[bestR, bestC]];
      const seen = new Set([`${bestR},${bestC}`]);
      const group = [];
      while (q.length) {
        const [cr, cc] = q.shift();
        group.push([cr, cc]);
        neighbors(cr, cc).forEach(([nr, nc]) => {
          const k = `${nr},${nc}`;
          if (!seen.has(k) && grid[nr][nc] === col) {
            seen.add(k);
            q.push([nr, nc]);
          }
        });
      }

      if (group.length >= 3) {
        group.forEach(([r, c]) => { grid[r][c] = -1; });
        let gain = group.length;
        // Drop unanchored islands from row 0
        const anchored = new Set();
        const aq = [];
        for (let c = 0; c < COLS; c++) {
          if (grid[0][c] !== -1) { anchored.add(`0,${c}`); aq.push([0, c]); }
        }
        while (aq.length) {
          const [ar, ac] = aq.shift();
          neighbors(ar, ac).forEach(([nr, nc]) => {
            const k = `${nr},${nc}`;
            if (!anchored.has(k) && grid[nr][nc] !== -1) {
              anchored.add(k);
              aq.push([nr, nc]);
            }
          });
        }
        for (let r = 0; r < 11; r++) {
          const maxC = r % 2 === 1 ? COLS - 1 : COLS;
          for (let c = 0; c < maxC; c++) {
            if (grid[r][c] !== -1 && !anchored.has(`${r},${c}`)) {
              grid[r][c] = -1;
              gain += 1;
            }
          }
        }
        popped += gain;
        global.ArcadeSound.match();
        ctx.updateStat("pops", `${Math.min(cfg.goalPops, popped)}/${cfg.goalPops}`);
        if (typeof ctx.updateProgress === "function") ctx.updateProgress(popped / cfg.goalPops, `${Math.min(cfg.goalPops, popped)} / ${cfg.goalPops} Popped`);
        if (popped >= cfg.goalPops) {
          running = false;
          draw();
          ctx.onWin({ stars: dropOffset === 0 ? 3 : 2, summary: `Popped ${popped} bubbles!` });
          return;
        }
      } else {
        global.ArcadeSound.click();
      }

      // Check remaining top bubbles; replenish top row if cleared early
      let anyBubble = false;
      for (let r = 0; r < 11; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== -1) {
            anyBubble = true;
            if (cellPos(r, c).y + R >= H - 56) {
              running = false;
              global.ArcadeSound.boom();
              draw();
              ctx.onFail({ summary: `Bubbles reached danger line (${popped}/${cfg.goalPops})` });
              return;
            }
          }
        }
      }
      if (!anyBubble) {
        for (let r = 0; r < 2; r++) {
          const maxC = r % 2 === 1 ? COLS - 1 : COLS;
          for (let c = 0; c < maxC; c++) grid[r][c] = pickColor();
        }
      }

      shotsSinceDrop += 1;
      if (shotsSinceDrop >= cfg.shotsBeforeDrop) {
        shotsSinceDrop = 0;
        dropOffset += 16;
      }
    }

    function shoot() {
      if (!running || paused || flying) return;
      flying = { x: W / 2, y: H - 34, vx: Math.cos(aimAngle) * 7.8, vy: Math.sin(aimAngle) * 7.8, col: curColor };
      curColor = nextColor;
      nextColor = pickColor();
      global.ArcadeSound.flap();
    }

    function step(dt) {
      if (!flying) return;
      flying.x += flying.vx * dt;
      flying.y += flying.vy * dt;
      if (flying.x - R < 6) { flying.x = 6 + R; flying.vx = Math.abs(flying.vx); }
      if (flying.x + R > W - 6) { flying.x = W - 6 - R; flying.vx = -Math.abs(flying.vx); }

      let hit = flying.y - R <= 22 + dropOffset;
      for (let r = 0; r < 11 && !hit; r++) {
        const maxC = r % 2 === 1 ? COLS - 1 : COLS;
        for (let c = 0; c < maxC; c++) {
          if (grid[r][c] === -1) continue;
          const p = cellPos(r, c);
          if (Math.hypot(flying.x - p.x, flying.y - p.y) <= R * 1.85) { hit = true; break; }
        }
      }
      if (hit) {
        const { x, y, col } = flying;
        flying = null;
        snapAndResolve(x, y, col);
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);

      canvasCtx.strokeStyle = "rgba(225, 29, 72, 0.35)";
      canvasCtx.setLineDash([5, 5]);
      canvasCtx.beginPath();
      canvasCtx.moveTo(0, H - 56);
      canvasCtx.lineTo(W, H - 56);
      canvasCtx.stroke();
      canvasCtx.setLineDash([]);

      for (let r = 0; r < 11; r++) {
        const maxC = r % 2 === 1 ? COLS - 1 : COLS;
        for (let c = 0; c < maxC; c++) {
          if (grid[r][c] === -1) continue;
          const p = cellPos(r, c);
          canvasCtx.fillStyle = PALETTE[grid[r][c]];
          canvasCtx.beginPath();
          canvasCtx.arc(p.x, p.y, R - 1.5, 0, Math.PI * 2);
          canvasCtx.fill();
          canvasCtx.fillStyle = "rgba(255,255,255,0.28)";
          canvasCtx.beginPath();
          canvasCtx.arc(p.x - 4, p.y - 4, 4, 0, Math.PI * 2);
          canvasCtx.fill();
        }
      }

      if (!flying) {
        canvasCtx.strokeStyle = "rgba(248, 250, 252, 0.45)";
        canvasCtx.lineWidth = 2;
        canvasCtx.beginPath();
        canvasCtx.moveTo(W / 2, H - 34);
        canvasCtx.lineTo(W / 2 + Math.cos(aimAngle) * 58, H - 34 + Math.sin(aimAngle) * 58);
        canvasCtx.stroke();
      } else {
        canvasCtx.fillStyle = PALETTE[flying.col];
        canvasCtx.beginPath();
        canvasCtx.arc(flying.x, flying.y, R - 1.5, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      canvasCtx.fillStyle = PALETTE[curColor];
      canvasCtx.beginPath();
      canvasCtx.arc(W / 2, H - 34, R - 1.5, 0, Math.PI * 2);
      canvasCtx.fill();
      canvasCtx.fillStyle = PALETTE[nextColor];
      canvasCtx.beginPath();
      canvasCtx.arc(W / 2 - 48, H - 28, 10, 0, Math.PI * 2);
      canvasCtx.fill();
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(2.2, Math.max(0.25, (ts - lastTs) / 16.6667));
      lastTs = ts;
      if (!paused) step(dt);
      draw();
      if (running) rafId = global.requestAnimationFrame(loop);
    }

    function onKeyDown(e) {
      if (paused || !running) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        aimAngle = Math.max(-Math.PI + 0.22, aimAngle - 0.1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        aimAngle = Math.min(-0.22, aimAngle + 0.1);
      } else if (e.key === " " || e.key === "ArrowUp") {
        e.preventDefault();
        shoot();
      }
    }

    function start() {
      if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      activeColors = Array.from({ length: cfg.colors }, (_, i) => i);
      grid = Array.from({ length: 12 }, (_, r) => {
        const maxC = r % 2 === 1 ? COLS - 1 : COLS;
        return Array.from({ length: maxC }, () => (r < cfg.rows ? pickColor() : -1));
      });
      curColor = pickColor();
      nextColor = pickColor();
      flying = null;
      popped = 0;
      shotsSinceDrop = 0;
      dropOffset = 0;
      aimAngle = -Math.PI / 2;
      running = true;
      paused = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "pops", label: "Popped", value: `0/${cfg.goalPops}` },
        { key: "colors", label: "Colors", value: String(cfg.colors) },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const aimFromPointer = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const x = ((clientX - rect.left) / rect.width) * W;
        const y = ((clientY - rect.top) / rect.height) * H;
        aimAngle = Math.max(-Math.PI + 0.22, Math.min(-0.22, Math.atan2(y - (H - 34), x - W / 2)));
      };
      canvas.addEventListener("pointermove", (e) => { if (!paused) aimFromPointer(e.clientX, e.clientY); });
      canvas.addEventListener("pointerdown", (e) => {
        if (paused || !running) return;
        aimFromPointer(e.clientX, e.clientY);
        shoot();
      });

      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) return;
      const fitCanvas = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 340, height: 420 };
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        const scale = Math.min(vp.width / W, vp.height / H);
        const dw = Math.max(170, Math.min(360, Math.floor(W * scale)));
        const dh = Math.floor((dw * H) / W);
        canvas.style.width = `${dw}px`;
        canvas.style.height = `${dh}px`;
        canvas.width = Math.round(dw * dpr);
        canvas.height = Math.round(dh * dpr);
        if (typeof canvasCtx.setTransform === "function") canvasCtx.setTransform((dw * dpr) / W, 0, 0, (dh * dpr) / H, 0, 0);
        draw();
      };
      container.appendChild(canvas);
      fitCanvas();
      if (typeof ctx.onResize === "function") ctx.onResize(fitCanvas);
      if (typeof global.requestAnimationFrame === "function") rafId = global.requestAnimationFrame(loop);
    }

    global.addEventListener("keydown", onKeyDown);
    start();

    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; lastTs = 0; },
      unmount: () => {
        running = false;
        if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "bubble-shooter",
    title: "Bubble Shooter",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/bubble-shooter.svg",
    summary: "Aim plasma bubbles to match 3+ colors and drop clusters cleanly.",
    levels: LEVELS,
    mount,
  });
})(window);
