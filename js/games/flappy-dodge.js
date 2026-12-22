(function (global) {
  "use strict";

  const W = 380;
  const H = 300;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goal = Math.min(40, 12 + Math.floor(idx * 0.58));
    const speed = Number((2.0 + idx * 0.036).toFixed(2));
    const gap = Math.max(76, 118 - Math.floor(idx * 0.85));
    return {
      level,
      goal,
      speed,
      gap,
      objective: `Flap past ${goal} glowing gates cleanly.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let canvasCtx = null;
    let birdY = H / 2;
    let birdVy = 0;
    let pipes = [];
    let puffs = [];
    let passed = 0;
    let started = false;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let lastFlapAt = 0;

    function spawnPipe(xPos) {
      const margin = 34;
      const maxTop = H - cfg.gap - margin;
      let topH = margin + Math.floor(Math.random() * Math.max(10, maxTop - margin));
      if (pipes.length > 0) {
        const prev = pipes[pipes.length - 1].topH;
        topH = Math.max(margin, Math.min(maxTop, prev + Math.max(-88, Math.min(88, topH - prev))));
      }
      const moveAmp = cfg.level >= 31 ? Math.min(18, 8 + Math.floor((cfg.level - 31) / 2)) : 0;
      pipes.push({
        x: xPos,
        topH,
        baseTopH: topH,
        phase: pipes.length * 0.9,
        moveAmp,
        w: 38,
        scored: false,
      });
    }

    function flap() {
      if (!running || paused) return;
      const now = Date.now();
      if (now - lastFlapAt < 85) return;
      lastFlapAt = now;
      if (!started) started = true;
      birdVy = -5.4;
      for (let i = 0; i < 4; i++) {
        puffs.push({ x: 78, y: birdY + 6, vx: -1.6 - Math.random(), vy: (Math.random() - 0.3) * 1.8, life: 12 });
      }
      global.ArcadeSound.flap();
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#0a0c10";
      canvasCtx.fillRect(0, 0, W, H);

      pipes.forEach((p) => {
        canvasCtx.fillStyle = "#16a34a";
        canvasCtx.fillRect(p.x, 0, p.w, p.topH);
        canvasCtx.fillRect(p.x, p.topH + cfg.gap, p.w, H - (p.topH + cfg.gap));
        canvasCtx.fillStyle = "#22c55e";
        canvasCtx.fillRect(p.x - 3, Math.max(0, p.topH - 10), p.w + 6, 10);
        canvasCtx.fillRect(p.x - 3, p.topH + cfg.gap, p.w + 6, 10);
      });

      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        canvasCtx.fillStyle = `rgba(243, 245, 248, ${Math.max(0, pf.life / 16)})`;
        canvasCtx.beginPath();
        canvasCtx.arc(pf.x, pf.y, 3, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      if (typeof canvasCtx.save === "function") {
        canvasCtx.save();
        canvasCtx.translate(88, birdY);
        canvasCtx.rotate(Math.max(-0.5, Math.min(0.8, birdVy * 0.08)));
        canvasCtx.fillStyle = "#eab308";
        canvasCtx.beginPath();
        canvasCtx.arc(0, 0, 12, 0, Math.PI * 2);
        canvasCtx.fill();
        canvasCtx.fillStyle = "#f97316";
        canvasCtx.fillRect(9, -3, 7, 5);
        canvasCtx.fillStyle = "#090b10";
        canvasCtx.beginPath();
        canvasCtx.arc(5, -3, 2.4, 0, Math.PI * 2);
        canvasCtx.fill();
        canvasCtx.restore();
      } else {
        canvasCtx.fillStyle = "#eab308";
        canvasCtx.beginPath();
        canvasCtx.arc(88, birdY, 12, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      if (!started) {
        canvasCtx.fillStyle = "#8b94a8";
        canvasCtx.font = "600 13px Segoe UI, sans-serif";
        canvasCtx.textAlign = "center";
        canvasCtx.fillText("Tap board or press Space to Flap!", W / 2, H / 2 + 48);
      }
    }

    function step(dt) {
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.life -= dt;
        if (pf.life <= 0) puffs.splice(i, 1);
      }
      if (!started) return;
      birdVy += 0.31 * dt;
      birdY += birdVy * dt;

      if (birdY - 12 <= 0 || birdY + 12 >= H) {
        running = false;
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Crashed after clearing ${passed}/${cfg.goal} gates` });
        return;
      }

      for (const p of pipes) {
        p.x -= cfg.speed * dt;
        if (p.moveAmp > 0) {
          p.phase += 0.04 * dt;
          p.topH = Math.max(26, Math.min(H - cfg.gap - 26, p.baseTopH + Math.sin(p.phase) * p.moveAmp));
        }
        const inX = 88 + 11 > p.x && 88 - 11 < p.x + p.w;
        const hitTop = birdY - 11 < p.topH;
        const hitBot = birdY + 11 > p.topH + cfg.gap;
        if (inX && (hitTop || hitBot)) {
          running = false;
          global.ArcadeSound.boom();
          ctx.onFail({ summary: `Bonked a gate! Cleared ${passed}/${cfg.goal}` });
          return;
        }
        if (!p.scored && p.x + p.w < 88) {
          p.scored = true;
          passed += 1;
          ctx.updateStat("gates", `${passed}/${cfg.goal}`);
          if (typeof ctx.updateProgress === "function") {
            ctx.updateProgress(passed / cfg.goal, `${passed} / ${cfg.goal} Gates`);
          }
          global.ArcadeSound.score();
          if (passed >= cfg.goal) {
            running = false;
            draw();
            ctx.onWin({ stars: 3, summary: `Flew past all ${cfg.goal} gates!` });
            return;
          }
        }
      }

      pipes = pipes.filter((p) => p.x + p.w > -20);
      const lastX = pipes.length ? pipes[pipes.length - 1].x : 0;
      if (lastX < W - 165) spawnPipe(W + 20);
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
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        if (!running) return;
        e.preventDefault();
        flap();
      }
    }

    function stopLoop() {
      running = false;
      if (rafId !== null) { global.cancelAnimationFrame(rafId); rafId = null; }
    }

    function start() {
      stopLoop();
      birdY = H / 2;
      birdVy = 0;
      pipes = [];
      puffs = [];
      passed = 0;
      started = false;
      running = true;
      paused = false;
      lastTs = 0;
      lastFlapAt = 0;
      container.innerHTML = "";
      spawnPipe(W - 40);

      ctx.initStats([
        { key: "gates", label: "Gates", value: `0/${cfg.goal}` },
        { key: "goal", label: "Target", value: String(cfg.goal) },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", flap);
      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) {
        container.innerHTML = `<div class="view-sub">Canvas unavailable in this browser context.</div>`;
        return;
      }

      const stage = document.createElement("div");
      stage.className = "arcade-stage";

      function fitCanvas() {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 360, height: 480, isLandscape: false };
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        const availW = vp.isLandscape ? vp.width - 150 : vp.width;
        const availH = vp.isLandscape ? vp.height - 6 : vp.height - 54;
        const scale = Math.min(availW / W, availH / H);
        const dispW = Math.max(195, Math.min(440, Math.floor(W * scale)));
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

      const tapBtn = document.createElement("button");
      tapBtn.type = "button";
      tapBtn.className = "btn btn-primary";
      tapBtn.textContent = "FLAP (Tap / Space)";
      tapBtn.addEventListener("pointerdown", flap);
      stage.appendChild(tapBtn);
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
    id: "flappy-dodge",
    title: "Flappy Dodge",
    category: "Funny Runner",
    group: "arcade",
    cover: "assets/covers/flappy-dodge.svg",
    summary: "50 responsive tap-to-flap flight levels dodging moving neon gates.",
    levels: LEVELS,
    mount,
  });
})(window);
