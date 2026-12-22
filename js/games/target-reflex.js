(function (global) {
  "use strict";

  const W = 340;
  const H = 380;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalHits = Math.min(45, 16 + Math.floor(idx * 0.6));
    const maxR = Math.max(22, 34 - Math.floor(idx * 0.24));
    const ttlMs = Math.max(850, 1750 - idx * 18);
    return {
      level,
      goalHits,
      maxR,
      ttlMs,
      objective: `Snap-click ${goalHits} shrinking targets before they decay (3 lives).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let targets = [];
    let particles = [];
    let hits = 0;
    let lives = 3;
    let spawnAcc = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;

    function spawnTarget() {
      const m = cfg.maxR + 14;
      targets.push({
        x: m + Math.random() * (W - m * 2),
        y: m + Math.random() * (H - m * 2),
        age: 0,
        ttl: cfg.ttlMs,
      });
    }

    function step(dt, dtMs) {
      spawnAcc += dtMs;
      if (spawnAcc >= Math.max(360, cfg.ttlMs * 0.55) && targets.length < 3) {
        spawnAcc = 0;
        spawnTarget();
      }
      for (let i = targets.length - 1; i >= 0; i--) {
        targets[i].age += dtMs;
        if (targets[i].age >= targets[i].ttl) {
          targets.splice(i, 1);
          lives -= 1;
          ctx.updateStat("lives", String(Math.max(0, lives)));
          global.ArcadeSound.oops();
          if (lives <= 0) {
            running = false;
            draw();
            ctx.onFail({ summary: `Too many targets decayed (${hits}/${cfg.goalHits})` });
            return;
          }
          if (!targets.length) spawnTarget();
        }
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

      targets.forEach((t) => {
        const pct = Math.max(0.15, 1 - t.age / t.ttl);
        const r = cfg.maxR * pct;
        canvasCtx.strokeStyle = "#38bdf8";
        canvasCtx.lineWidth = 2.5;
        canvasCtx.beginPath();
        canvasCtx.arc(t.x, t.y, cfg.maxR, 0, Math.PI * 2);
        canvasCtx.stroke();

        canvasCtx.fillStyle = "#e11d48";
        canvasCtx.beginPath();
        canvasCtx.arc(t.x, t.y, r, 0, Math.PI * 2);
        canvasCtx.fill();

        canvasCtx.fillStyle = "#f8fafc";
        canvasCtx.beginPath();
        canvasCtx.arc(t.x, t.y, Math.max(3, r * 0.32), 0, Math.PI * 2);
        canvasCtx.fill();
      });

      particles.forEach((p) => {
        canvasCtx.fillStyle = p.col;
        canvasCtx.fillRect(p.x - 2, p.y - 2, 4, 4);
      });
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dtMs = Math.min(45, Math.max(4, ts - lastTs));
      const dt = dtMs / 16.6667;
      lastTs = ts;
      if (!paused) step(dt, dtMs);
      draw();
      if (running) rafId = global.requestAnimationFrame(loop);
    }

    function start() {
      if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      targets = [];
      particles = [];
      hits = 0;
      lives = 3;
      spawnAcc = 0;
      running = true;
      paused = false;
      spawnTarget();
      container.innerHTML = "";

      ctx.initStats([
        { key: "hits", label: "Hits", value: `0/${cfg.goalHits}` },
        { key: "lives", label: "Lives", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", (e) => {
        if (!running || paused) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * W;
        const y = ((e.clientY - rect.top) / rect.height) * H;
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          if (Math.hypot(x - t.x, y - t.y) <= cfg.maxR + 8) {
            targets.splice(i, 1);
            hits += 1;
            for (let k = 0; k < 6; k++) {
              const a = Math.random() * Math.PI * 2;
              particles.push({ x: t.x, y: t.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 14, col: "#38bdf8" });
            }
            global.ArcadeSound.bonk();
            ctx.updateStat("hits", `${hits}/${cfg.goalHits}`);
            if (typeof ctx.updateProgress === "function") ctx.updateProgress(hits / cfg.goalHits, `${hits} / ${cfg.goalHits} Targets`);
            if (hits >= cfg.goalHits) {
              running = false;
              draw();
              ctx.onWin({ stars: lives === 3 ? 3 : 2, summary: `Hit ${cfg.goalHits} targets (${lives} lives)` });
              return;
            }
            if (!targets.length) spawnTarget();
            return;
          }
        }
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

    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; lastTs = 0; },
      unmount: () => {
        running = false;
        if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "target-reflex",
    title: "Aim Reflex Trainer",
    category: "Reflex Memory",
    group: "memory",
    cover: "assets/covers/target-reflex.svg",
    summary: "Snap-click shrinking precision targets before decay to build combo streaks.",
    levels: LEVELS,
    mount,
  });
})(window);
