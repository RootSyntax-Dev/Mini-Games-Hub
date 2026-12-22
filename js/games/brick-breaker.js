(function (global) {
  "use strict";

  const W = 380;
  const H = 320;
  const ROW_COLORS = ["#e11d48", "#f97316", "#eab308", "#22c55e", "#38bdf8", "#a855f7"];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const rows = Math.min(6, 3 + Math.floor(idx / 12));
    const cols = Math.min(8, 5 + Math.floor(idx / 14));
    const speed = Number((2.9 + idx * 0.042).toFixed(2));
    const paddleW = Math.max(58, 88 - Math.floor(idx * 0.55));
    return {
      level,
      rows,
      cols,
      speed,
      paddleW,
      objective: `Smash all ${rows * cols} neon bricks (3 lives).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let canvasCtx = null;
    let bricks = [];
    let particles = [];
    let paddleX = (W - cfg.paddleW) / 2;
    let ball = { x: W / 2, y: H - 46, vx: cfg.speed * 0.72, vy: -cfg.speed * 0.85, r: 7 };
    let lives = 3;
    let broken = 0;
    let combo = 0;
    let paused = false;
    let launched = false;
    let running = true;
    let rafId = null;
    let lastTs = 0;
    let keys = { left: false, right: false };

    function buildBricks() {
      const pad = 10, gap = 6, bh = 17;
      const bw = (W - pad * 2 - gap * (cfg.cols - 1)) / cfg.cols;
      bricks = [];
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < cfg.cols; c++) {
          bricks.push({
            x: pad + c * (bw + gap),
            y: 30 + r * (bh + gap),
            w: bw,
            h: bh,
            color: ROW_COLORS[r % ROW_COLORS.length],
            alive: true,
          });
        }
      }
    }

    function spawnParticles(cx, cy, color) {
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        particles.push({ x: cx, y: cy, vx: Math.cos(ang) * 2.2, vy: Math.sin(ang) * 2.2, life: 14, color });
      }
    }

    function resetBallOnPaddle() {
      launched = false;
      combo = 0;
      ball.x = paddleX + cfg.paddleW / 2;
      ball.y = H - 34;
      ball.vx = (Math.random() > 0.5 ? 1 : -1) * cfg.speed * 0.7;
      ball.vy = -cfg.speed * 0.9;
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#0a0c10";
      canvasCtx.fillRect(0, 0, W, H);

      bricks.forEach((b) => {
        if (!b.alive) return;
        canvasCtx.fillStyle = b.color;
        canvasCtx.fillRect(b.x, b.y, b.w, b.h);
      });

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        canvasCtx.fillStyle = p.color;
        canvasCtx.globalAlpha = Math.max(0, p.life / 14);
        canvasCtx.fillRect(p.x - 2, p.y - 2, 4, 4);
        canvasCtx.globalAlpha = 1;
        if (p.life <= 0) particles.splice(i, 1);
      }

      canvasCtx.fillStyle = "#f3f5f8";
      canvasCtx.fillRect(paddleX, H - 22, cfg.paddleW, 10);

      canvasCtx.fillStyle = "#38bdf8";
      canvasCtx.beginPath();
      canvasCtx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      canvasCtx.fill();

      if (!launched || paused) {
        canvasCtx.fillStyle = "rgba(10, 12, 16, 0.45)";
        canvasCtx.fillRect(0, 0, W, H);
        canvasCtx.fillStyle = "#f3f5f8";
        canvasCtx.font = "700 13px Segoe UI, sans-serif";
        canvasCtx.textAlign = "center";
        canvasCtx.fillText(
          paused ? "PAUSED" : "Tap board or press Space to launch",
          W / 2,
          H / 2 + 34
        );
      }
    }

    function step(dt) {
      if (keys.left) paddleX -= 6.2 * dt;
      if (keys.right) paddleX += 6.2 * dt;
      paddleX = Math.max(4, Math.min(W - cfg.paddleW - 4, paddleX));

      if (!launched) {
        ball.x = paddleX + cfg.paddleW / 2;
        return;
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - ball.r <= 0 || ball.x + ball.r >= W) {
        ball.vx *= -1;
        // Prevent degenerate near-horizontal infinite wall bouncing
        if (Math.abs(ball.vy) < 1.15) {
          ball.vy = (ball.vy >= 0 ? 1 : -1) * 1.35;
        }
        ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x));
        global.ArcadeSound.slide();
      }
      if (ball.y - ball.r <= 0) {
        ball.vy *= -1;
        ball.y = ball.r;
        global.ArcadeSound.slide();
      }

      if (
        ball.vy > 0 &&
        ball.y + ball.r >= H - 22 &&
        ball.y - ball.r <= H - 10 &&
        ball.x >= paddleX - 4 &&
        ball.x <= paddleX + cfg.paddleW + 4
      ) {
        const rel = (ball.x - (paddleX + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const speed = Math.hypot(ball.vx, ball.vy);
        const angle = rel * (Math.PI / 3);
        ball.vx = speed * Math.sin(angle);
        ball.vy = -Math.abs(speed * Math.cos(angle));
        combo = 0;
        global.ArcadeSound.bounce(1);
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
          b.alive = false;
          ball.vy *= -1;
          broken += 1;
          combo += 1;
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color);
          global.ArcadeSound.bounce(combo);
          ctx.updateStat("bricks", `${broken}/${bricks.length}`);
          if (broken >= bricks.length) {
            running = false;
            draw();
            ctx.onWin({ stars: lives === 3 ? 3 : lives === 2 ? 2 : 1, summary: `Smashed ${bricks.length} bricks (${lives} lives left)` });
            return;
          }
          break;
        }
      }

      if (ball.y - ball.r > H) {
        lives -= 1;
        ctx.updateStat("lives", String(lives));
        global.ArcadeSound.oops();
        if (lives <= 0) {
          running = false;
          ctx.onFail({ summary: `Out of lives (${broken}/${bricks.length} bricks broken)` });
          return;
        }
        resetBallOnPaddle();
      }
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
      if (down && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        if (typeof ctx.requestPause === "function") ctx.requestPause();
        else paused = !paused;
        return;
      }
      if (down && e.key === " ") {
        if (!launched) { e.preventDefault(); launched = true; global.ArcadeSound.click(); }
      }
    }
    const downFn = (e) => onKey(e, true);
    const upFn = (e) => onKey(e, false);

    function stopLoop() {
      running = false;
      if (rafId !== null) { global.cancelAnimationFrame(rafId); rafId = null; }
    }

    function start() {
      stopLoop();
      lives = 3;
      broken = 0;
      particles = [];
      paused = false;
      running = true;
      lastTs = 0;
      paddleX = (W - cfg.paddleW) / 2;
      buildBricks();
      resetBallOnPaddle();
      container.innerHTML = "";

      ctx.initStats([
        { key: "bricks", label: "Bricks", value: `0/${bricks.length}` },
        { key: "lives", label: "Lives", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const movePaddle = (clientX) => {
        if (paused) return;
        const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, width: W };
        const px = ((clientX - rect.left) / (rect.width || W)) * W;
        paddleX = Math.max(4, Math.min(W - cfg.paddleW - 4, px - cfg.paddleW / 2));
      };
      canvas.addEventListener("pointermove", (e) => movePaddle(e.clientX));
      canvas.addEventListener("pointerdown", (e) => {
        if (paused) return;
        movePaddle(e.clientX);
        if (!launched) { launched = true; global.ArcadeSound.click(); }
      });
      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) {
        container.innerHTML = `<div class="view-sub">Canvas unavailable in this browser context.</div>`;
        return;
      }

      function fitCanvas() {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 360, height: 420 };
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        const scale = Math.min(vp.width / W, vp.height / H);
        const dispW = Math.max(200, Math.min(440, Math.floor(W * scale)));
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

      container.appendChild(canvas);
      fitCanvas();
      if (typeof ctx.onResize === "function") ctx.onResize(fitCanvas);
      if (typeof global.requestAnimationFrame === "function") {
        rafId = global.requestAnimationFrame(loop);
      }
    }

    global.addEventListener("keydown", downFn);
    global.addEventListener("keyup", upFn);
    start();

    return {
      restart: start,
      pause: () => { if (running) paused = true; },
      resume: () => { if (running) { paused = false; lastTs = 0; } },
      unmount: () => {
        stopLoop();
        global.removeEventListener("keydown", downFn);
        global.removeEventListener("keyup", upFn);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "brick-breaker",
    title: "Brick Breaker",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/brick-breaker.svg",
    summary: "50 levels with particle explosions, responsive touch drag & combo bounces.",
    levels: LEVELS,
    mount,
  });
})(window);
