(function (global) {
  "use strict";

  const W = 340;
  const H = 420;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalPts = Math.min(9, 3 + Math.floor(idx / 8));
    const aiSpeed = Number((2.3 + idx * 0.055).toFixed(2));
    const ballSpeed = Number((3.6 + idx * 0.05).toFixed(2));
    const hasBumpers = level >= 20;
    return {
      level,
      goalPts,
      aiSpeed,
      ballSpeed,
      hasBumpers,
      objective: `Score ${goalPts} points against AI before it reaches ${goalPts}${hasBumpers ? " (with mid-court bumpers)" : ""}.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let pX = W / 2 - 42;
    let aiX = W / 2 - 42;
    const padW = Math.max(60, 86 - Math.floor(levelNum * 0.45));
    let ball = { x: W / 2, y: H / 2, vx: 2.2, vy: cfg.ballSpeed, r: 7 };
    let myPts = 0;
    let aiPts = 0;
    let rally = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;
    let keys = { left: false, right: false };
    let particles = [];

    function resetBall(dirY) {
      const ang = (Math.random() * 0.9 - 0.45);
      const spd = cfg.ballSpeed;
      ball = { x: W / 2, y: H / 2, vx: spd * Math.sin(ang), vy: spd * Math.cos(ang) * dirY, r: 7 };
      rally = 0;
    }

    function burst(x, y, col) {
      for (let i = 0; i < 8 && particles.length < 36; i++) {
        const a = Math.random() * Math.PI * 2;
        particles.push({ x, y, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, life: 16, col });
      }
    }

    function step(dt) {
      if (keys.left) pX -= 5.6 * dt;
      if (keys.right) pX += 5.6 * dt;
      pX = Math.max(8, Math.min(W - padW - 8, pX));

      const aiCenter = aiX + padW / 2;
      const diff = ball.x - aiCenter;
      if (Math.abs(diff) > 4) aiX += Math.sign(diff) * Math.min(Math.abs(diff), cfg.aiSpeed * dt);
      aiX = Math.max(8, Math.min(W - padW - 8, aiX));

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - ball.r < 6) { ball.x = 6 + ball.r; ball.vx = Math.abs(ball.vx); global.ArcadeSound.ui(); }
      if (ball.x + ball.r > W - 6) { ball.x = W - 6 - ball.r; ball.vx = -Math.abs(ball.vx); global.ArcadeSound.ui(); }

      if (cfg.hasBumpers) {
        for (const bx of [W * 0.28, W * 0.72]) {
          const dx = ball.x - bx, dy = ball.y - H / 2;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < ball.r + 12) {
            const nx = dx / dist, ny = dy / dist;
            const dot = ball.vx * nx + ball.vy * ny;
            ball.vx -= 2 * dot * nx;
            ball.vy -= 2 * dot * ny;
            ball.x = bx + nx * (ball.r + 13);
            ball.y = H / 2 + ny * (ball.r + 13);
            burst(bx, H / 2, "#facc15");
            global.ArcadeSound.bounce(2);
          }
        }
      }

      // Player paddle
      if (ball.vy > 0 && ball.y + ball.r >= H - 24 && ball.y - ball.r <= H - 12 && ball.x >= pX - 4 && ball.x <= pX + padW + 4) {
        const rel = Math.max(-1, Math.min(1, (ball.x - (pX + padW / 2)) / (padW / 2)));
        rally += 1;
        const spd = Math.min(8.5, cfg.ballSpeed + rally * 0.14);
        const ang = rel * (Math.PI / 3.1);
        ball.vx = spd * Math.sin(ang);
        ball.vy = -Math.abs(spd * Math.cos(ang));
        ball.y = H - 24 - ball.r;
        burst(ball.x, H - 24, "#e11d48");
        global.ArcadeSound.bounce(rally);
      }

      // AI paddle
      if (ball.vy < 0 && ball.y - ball.r <= 24 && ball.y + ball.r >= 12 && ball.x >= aiX - 4 && ball.x <= aiX + padW + 4) {
        const rel = Math.max(-1, Math.min(1, (ball.x - (aiX + padW / 2)) / (padW / 2)));
        rally += 1;
        const spd = Math.min(8.5, cfg.ballSpeed + rally * 0.12);
        const ang = rel * (Math.PI / 3.2);
        ball.vx = spd * Math.sin(ang);
        ball.vy = Math.abs(spd * Math.cos(ang));
        ball.y = 24 + ball.r;
        burst(ball.x, 24, "#38bdf8");
        global.ArcadeSound.slide();
      }

      if (ball.y < -10) {
        myPts += 1;
        global.ArcadeSound.score();
        ctx.updateStat("score", `${myPts} — ${aiPts}`);
        if (typeof ctx.updateProgress === "function") ctx.updateProgress(myPts / cfg.goalPts, `You ${myPts} — ${aiPts} AI`);
        if (myPts >= cfg.goalPts) {
          running = false;
          draw();
          ctx.onWin({ stars: aiPts === 0 ? 3 : aiPts <= Math.floor(cfg.goalPts / 2) ? 2 : 1, summary: `Won duel ${myPts}-${aiPts}` });
          return;
        }
        resetBall(1);
      } else if (ball.y > H + 10) {
        aiPts += 1;
        global.ArcadeSound.oops();
        ctx.updateStat("score", `${myPts} — ${aiPts}`);
        if (aiPts >= cfg.goalPts) {
          running = false;
          draw();
          ctx.onFail({ summary: `AI won duel ${aiPts}-${myPts}` });
          return;
        }
        resetBall(-1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx * dt;
        particles[i].y += particles[i].vy * dt;
        particles[i].life -= dt;
        if (particles[i].life <= 0) particles.splice(i, 1);
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);
      canvasCtx.strokeStyle = "#1c2436";
      canvasCtx.setLineDash([6, 6]);
      canvasCtx.beginPath();
      canvasCtx.moveTo(0, H / 2);
      canvasCtx.lineTo(W, H / 2);
      canvasCtx.stroke();
      canvasCtx.setLineDash([]);

      if (cfg.hasBumpers) {
        for (const bx of [W * 0.28, W * 0.72]) {
          canvasCtx.fillStyle = "#facc15";
          canvasCtx.beginPath();
          canvasCtx.arc(bx, H / 2, 12, 0, Math.PI * 2);
          canvasCtx.fill();
        }
      }

      canvasCtx.fillStyle = "#38bdf8";
      canvasCtx.fillRect(aiX, 14, padW, 10);
      canvasCtx.fillStyle = "#e11d48";
      canvasCtx.fillRect(pX, H - 24, padW, 10);

      canvasCtx.fillStyle = "#f8fafc";
      canvasCtx.beginPath();
      canvasCtx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      canvasCtx.fill();

      particles.forEach((p) => {
        canvasCtx.fillStyle = p.col;
        canvasCtx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      });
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
      myPts = 0;
      aiPts = 0;
      pX = W / 2 - padW / 2;
      aiX = W / 2 - padW / 2;
      particles = [];
      running = true;
      paused = false;
      resetBall(1);
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Score", value: "0 — 0" },
        { key: "goal", label: "First To", value: String(cfg.goalPts) },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const movePointer = (clientX) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const x = ((clientX - rect.left) / rect.width) * W;
        pX = Math.max(8, Math.min(W - padW - 8, x - padW / 2));
      };
      canvas.addEventListener("pointermove", (e) => { if (!paused) movePointer(e.clientX); });
      canvas.addEventListener("pointerdown", (e) => { if (!paused) movePointer(e.clientX); });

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
    id: "neon-pong",
    title: "Neon Pong Duel",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/neon-pong.svg",
    summary: "High-speed neon table-tennis rallies vs. AI with spin angles & speedups.",
    levels: LEVELS,
    mount,
  });
})(window);
