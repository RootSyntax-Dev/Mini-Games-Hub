(function (global) {
  "use strict";

  const W = 360;
  const H = 410;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const rows = Math.min(5, 3 + Math.floor(idx / 16));
    const cols = Math.min(8, 6 + Math.floor(idx / 20));
    const speed = Number((0.45 + idx * 0.02).toFixed(2));
    const fireRate = Math.max(0.012, 0.008 + idx * 0.0005);
    return {
      level,
      rows,
      cols,
      speed,
      fireRate,
      objective: `Blast all ${rows * cols} descending invaders while protecting your 3 shields.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let shipX = W / 2;
    let lives = 3;
    let invaders = [];
    let swarmDir = 1;
    let bullets = [];
    let enemyBullets = [];
    let bunkers = [];
    let totalAliens = 1;
    let cleared = 0;
    let fireCooldown = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;
    let keys = { left: false, right: false };

    function step(dt) {
      if (keys.left) shipX -= 4.5 * dt;
      if (keys.right) shipX += 4.5 * dt;
      shipX = Math.max(18, Math.min(W - 18, shipX));

      fireCooldown -= dt * 16.6;
      if (fireCooldown <= 0 && bullets.length < 4) {
        bullets.push({ x: shipX, y: H - 40 });
        fireCooldown = 230;
        global.ArcadeSound.ui();
      }

      let hitEdge = false;
      invaders.forEach((a) => {
        if (!a.alive) return;
        a.x += swarmDir * cfg.speed * dt;
        if (a.x < 16 || a.x > W - 16) hitEdge = true;
        if (Math.random() < cfg.fireRate * 0.05 * dt && enemyBullets.length < 5) {
          enemyBullets.push({ x: a.x, y: a.y + 10 });
        }
      });
      if (hitEdge) {
        swarmDir *= -1;
        invaders.forEach((a) => {
          if (!a.alive) return;
          a.y += 12;
          if (a.y >= H - 52) {
            running = false;
            global.ArcadeSound.boom();
            draw();
            ctx.onFail({ summary: `Invaders breached defense (${cleared}/${totalAliens})` });
          }
        });
        if (!running) return;
      }

      for (let bi = bullets.length - 1; bi >= 0; bi--) {
        const b = bullets[bi];
        b.y -= 7.4 * dt;
        if (b.y < 0) { bullets.splice(bi, 1); continue; }
        let removed = false;
        for (const a of invaders) {
          if (a.alive && Math.abs(b.x - a.x) < 12 && Math.abs(b.y - a.y) < 10) {
            a.alive = false;
            cleared += 1;
            removed = true;
            global.ArcadeSound.bonk();
            ctx.updateStat("aliens", `${cleared}/${totalAliens}`);
            if (typeof ctx.updateProgress === "function") ctx.updateProgress(cleared / totalAliens, `${cleared} / ${totalAliens} Invaders`);
            if (cleared >= totalAliens) {
              running = false;
              draw();
              ctx.onWin({ stars: lives === 3 ? 3 : lives === 2 ? 2 : 1, summary: `Eliminated all ${totalAliens} invaders!` });
              return;
            }
            break;
          }
        }
        if (removed) bullets.splice(bi, 1);
      }

      for (let ei = enemyBullets.length - 1; ei >= 0; ei--) {
        const eb = enemyBullets[ei];
        eb.y += 3.6 * dt;
        if (eb.y > H) { enemyBullets.splice(ei, 1); continue; }
        let blocked = false;
        for (const bk of bunkers) {
          if (bk.hp > 0 && eb.x > bk.x && eb.x < bk.x + bk.w && eb.y > bk.y && eb.y < bk.y + bk.h) {
            bk.hp -= 1;
            blocked = true;
            break;
          }
        }
        if (blocked) { enemyBullets.splice(ei, 1); continue; }
        if (Math.abs(eb.x - shipX) < 15 && Math.abs(eb.y - (H - 28)) < 11) {
          enemyBullets.splice(ei, 1);
          lives -= 1;
          ctx.updateStat("lives", String(Math.max(0, lives)));
          global.ArcadeSound.boom();
          if (lives <= 0) {
            running = false;
            draw();
            ctx.onFail({ summary: `Ship destroyed (${cleared}/${totalAliens} invaders)` });
            return;
          }
        }
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#070a11";
      canvasCtx.fillRect(0, 0, W, H);

      bunkers.forEach((bk) => {
        if (bk.hp <= 0) return;
        canvasCtx.fillStyle = bk.hp >= 3 ? "#22c55e" : bk.hp === 2 ? "#eab308" : "#ef4444";
        canvasCtx.fillRect(bk.x, bk.y, bk.w, bk.h);
      });

      invaders.forEach((a) => {
        if (!a.alive) return;
        canvasCtx.fillStyle = a.col;
        canvasCtx.fillRect(a.x - 10, a.y - 7, 20, 14);
        canvasCtx.fillStyle = "#090c14";
        canvasCtx.fillRect(a.x - 6, a.y - 3, 4, 4);
        canvasCtx.fillRect(a.x + 2, a.y - 3, 4, 4);
      });

      canvasCtx.fillStyle = "#38bdf8";
      bullets.forEach((b) => canvasCtx.fillRect(b.x - 1.5, b.y - 6, 3, 10));
      canvasCtx.fillStyle = "#fb7185";
      enemyBullets.forEach((eb) => canvasCtx.fillRect(eb.x - 2, eb.y - 4, 4, 8));

      canvasCtx.fillStyle = "#f8fafc";
      canvasCtx.beginPath();
      canvasCtx.moveTo(shipX, H - 40);
      canvasCtx.lineTo(shipX + 14, H - 20);
      canvasCtx.lineTo(shipX - 14, H - 20);
      canvasCtx.closePath();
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

    function onKey(e, down) {
      if (paused) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); keys.left = down; }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); keys.right = down; }
    }
    const downFn = (e) => onKey(e, true);
    const upFn = (e) => onKey(e, false);

    function start() {
      if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      shipX = W / 2;
      lives = 3;
      cleared = 0;
      swarmDir = 1;
      bullets = [];
      enemyBullets = [];
      fireCooldown = 0;
      running = true;
      paused = false;

      const rowCols = ["#e11d48", "#f97316", "#eab308", "#22c55e", "#a855f7"];
      invaders = [];
      const gapX = (W - 76) / Math.max(1, cfg.cols - 1);
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < cfg.cols; c++) {
          invaders.push({ x: 38 + c * gapX, y: 36 + r * 28, alive: true, col: rowCols[r % rowCols.length] });
        }
      }
      totalAliens = invaders.length;
      bunkers = [42, W / 2 - 26, W - 94].map((x) => ({ x, y: H - 72, w: 52, h: 12, hp: 4 }));

      container.innerHTML = "";
      ctx.initStats([
        { key: "aliens", label: "Swarm", value: `0/${totalAliens}` },
        { key: "lives", label: "Shields", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const moveShip = (clientX) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        shipX = Math.max(18, Math.min(W - 18, ((clientX - rect.left) / rect.width) * W));
      };
      canvas.addEventListener("pointermove", (e) => { if (!paused) moveShip(e.clientX); });
      canvas.addEventListener("pointerdown", (e) => { if (!paused) moveShip(e.clientX); });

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

    global.addEventListener("keydown", downFn);
    global.addEventListener("keyup", upFn);
    start();

    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; lastTs = 0; },
      unmount: () => {
        running = false;
        if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
        global.removeEventListener("keydown", downFn);
        global.removeEventListener("keyup", upFn);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "alien-swarm",
    title: "Space Invaders Swarm",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/alien-swarm.svg",
    summary: "Defend bunker shields and blast descending alien formations wave by wave.",
    levels: LEVELS,
    mount,
  });
})(window);
