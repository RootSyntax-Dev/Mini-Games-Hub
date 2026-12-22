(function (global) {
  "use strict";

  const W = 380;
  const H = 320;
  const ROW_COLORS = ["#e11d48", "#f97316", "#eab308", "#22c55e", "#38bdf8", "#a855f7"];

  const PATTERNS = ["solid", "checker", "pyramid", "tunnel", "fortress"];
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const rows = Math.min(7, 4 + Math.floor(idx / 14));
    const cols = Math.min(9, 6 + Math.floor(idx / 18));
    const speed = Number((2.9 + idx * 0.04).toFixed(2));
    const paddleW = Math.max(58, 88 - Math.floor(idx * 0.55));
    const pattern = PATTERNS[idx % PATTERNS.length];
    return {
      level,
      rows,
      cols,
      speed,
      paddleW,
      pattern,
      objective: `Smash all ${pattern} bricks cleanly (3 lives).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let canvasCtx = null;
    let bricks = [];
    let particles = [];
    let powerups = [];
    let wideTimerMs = 0;
    let curPaddleW = cfg.paddleW;
    let paddleX = (W - cfg.paddleW) / 2;
    let balls = [];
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
          if (cfg.pattern === "checker" && (r + c) % 2 === 1 && cfg.rows >= 4) continue;
          if (cfg.pattern === "pyramid" && Math.abs(c - (cfg.cols - 1) / 2) > r + 1.2) continue;
          if (cfg.pattern === "tunnel" && r >= 1 && r < cfg.rows - 1 && c >= Math.floor(cfg.cols / 2) - 1 && c <= Math.floor(cfg.cols / 2)) continue;
          const armored = cfg.level >= 16 && (cfg.pattern === "fortress" ? r === cfg.rows - 1 : r === 0 && c % 2 === 0);
          bricks.push({
            x: pad + c * (bw + gap),
            y: 30 + r * (bh + gap),
            w: bw,
            h: bh,
            hp: armored ? 2 : 1,
            maxHp: armored ? 2 : 1,
            color: ROW_COLORS[r % ROW_COLORS.length],
            alive: true,
          });
        }
      }
      if (bricks.length < 4) {
        for (let c = 0; c < cfg.cols; c++) {
          bricks.push({ x: pad + c * (bw + gap), y: 34, w: bw, h: bh, hp: 1, maxHp: 1, color: ROW_COLORS[0], alive: true });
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
      powerups = [];
      wideTimerMs = 0;
      curPaddleW = cfg.paddleW;
      balls = [{
        x: paddleX + curPaddleW / 2,
        y: H - 34,
        vx: (Math.random() > 0.5 ? 1 : -1) * cfg.speed * 0.7,
        vy: -cfg.speed * 0.9,
        r: 7,
      }];
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#0a0c10";
      canvasCtx.fillRect(0, 0, W, H);

      bricks.forEach((b) => {
        if (!b.alive) return;
        canvasCtx.fillStyle = b.color;
        canvasCtx.fillRect(b.x, b.y, b.w, b.h);
        if (b.hp > 1) {
          canvasCtx.strokeStyle = "#f8fafc";
          canvasCtx.lineWidth = 2;
          canvasCtx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        }
      });

      for (const pu of powerups) {
        canvasCtx.fillStyle = pu.kind === "WIDE" ? "#38bdf8" : pu.kind === "MULTI" ? "#eab308" : "#22c55e";
        canvasCtx.fillRect(pu.x - 18, pu.y - 7, 36, 14);
        canvasCtx.fillStyle = "#090b10";
        canvasCtx.font = "800 8px Segoe UI, sans-serif";
        canvasCtx.textAlign = "center";
        canvasCtx.fillText(pu.kind === "WIDE" ? "WIDE" : pu.kind === "MULTI" ? "MULTI" : "+1♥", pu.x, pu.y + 3);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        canvasCtx.fillStyle = p.color;
        canvasCtx.globalAlpha = Math.max(0, p.life / 14);
        canvasCtx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
      canvasCtx.globalAlpha = 1;

      canvasCtx.fillStyle = wideTimerMs > 0 ? "#38bdf8" : "#f3f5f8";
      canvasCtx.fillRect(paddleX, H - 22, curPaddleW, 10);

      for (const ball of balls) {
        canvasCtx.fillStyle = "#38bdf8";
        canvasCtx.beginPath();
        canvasCtx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        canvasCtx.fill();
      }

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
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      if (wideTimerMs > 0) {
        wideTimerMs = Math.max(0, wideTimerMs - dt * 16.6667);
        curPaddleW = wideTimerMs > 0 ? Math.min(136, Math.round(cfg.paddleW * 1.38)) : cfg.paddleW;
      }

      if (keys.left) paddleX -= 6.2 * dt;
      if (keys.right) paddleX += 6.2 * dt;
      paddleX = Math.max(4, Math.min(W - curPaddleW - 4, paddleX));

      for (let i = powerups.length - 1; i >= 0; i--) {
        const pu = powerups[i];
        pu.y += 2.1 * dt;
        if (pu.y + 7 >= H - 22 && pu.y - 7 <= H - 12 && pu.x + 18 >= paddleX && pu.x - 18 <= paddleX + curPaddleW) {
          if (pu.kind === "WIDE") {
            wideTimerMs = 8000;
            curPaddleW = Math.min(136, Math.round(cfg.paddleW * 1.38));
          } else if (pu.kind === "MULTI" && balls.length > 0 && balls.length < 3) {
            const src = balls[0];
            balls.push({ x: src.x, y: src.y, vx: -src.vx || cfg.speed * 0.7, vy: -Math.abs(src.vy), r: 7 });
            if (balls.length < 3) {
              balls.push({ x: src.x, y: src.y, vx: src.vx * 0.5 || -cfg.speed * 0.5, vy: -Math.abs(src.vy), r: 7 });
            }
          } else if (lives < 4) {
            lives += 1;
            ctx.updateStat("lives", String(lives));
          }
          global.ArcadeSound.match();
          powerups.splice(i, 1);
        } else if (pu.y - 10 > H) {
          powerups.splice(i, 1);
        }
      }

      if (!launched) {
        if (balls[0]) balls[0].x = paddleX + curPaddleW / 2;
        return;
      }

      for (let bi = balls.length - 1; bi >= 0; bi--) {
        const ball = balls[bi];
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x - ball.r <= 0 || ball.x + ball.r >= W) {
          ball.vx *= -1;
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
          ball.x <= paddleX + curPaddleW + 4
        ) {
          const rel = (ball.x - (paddleX + curPaddleW / 2)) / (curPaddleW / 2);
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
            b.hp -= 1;
            const overlapX = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
            const overlapY = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
            if (overlapX < overlapY) ball.vx *= -1;
            else ball.vy *= -1;
            if (Math.abs(ball.vy) < 1.15) ball.vy = (ball.vy >= 0 ? 1 : -1) * 1.35;

            if (b.hp <= 0) {
              b.alive = false;
              broken += 1;
              if (Math.random() < 0.18) {
                const rRoll = Math.random();
                const kind = rRoll < 0.45 ? "WIDE" : rRoll < 0.82 ? "MULTI" : "LIFE";
                powerups.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, kind });
              }
            }
            combo += 1;
            spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color);
            global.ArcadeSound.bounce(combo);
            ctx.updateStat("bricks", `${broken}/${bricks.length}`);
            if (typeof ctx.updateProgress === "function") {
              ctx.updateProgress(broken / bricks.length, `${broken} / ${bricks.length} Bricks`);
            }
            if (broken >= bricks.length) {
              running = false;
              draw();
              ctx.onWin({ stars: lives >= 3 ? 3 : lives === 2 ? 2 : 1, summary: `Smashed ${bricks.length} bricks (${lives} lives left)` });
              return;
            }
            break;
          }
        }

        if (ball.y - ball.r > H) {
          balls.splice(bi, 1);
        }
      }

      if (balls.length === 0) {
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
      powerups = [];
      wideTimerMs = 0;
      curPaddleW = cfg.paddleW;
      paused = false;
      running = true;
      lastTs = 0;
      paddleX = (W - curPaddleW) / 2;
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
        paddleX = Math.max(4, Math.min(W - curPaddleW - 4, px - curPaddleW / 2));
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
