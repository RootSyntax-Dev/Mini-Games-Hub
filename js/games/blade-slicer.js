(function (global) {
  "use strict";

  const W = 360;
  const H = 400;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalSlices = Math.min(48, 14 + Math.floor(idx * 0.7));
    const spawnMs = Math.max(420, 880 - idx * 9);
    const bombRate = Math.min(0.26, 0.1 + idx * 0.003);
    return {
      level,
      goalSlices,
      spawnMs,
      bombRate,
      objective: `Slice ${goalSlices} flying plasma orbs cleanly while dodging crimson bombs.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let orbs = [];
    let trail = [];
    let sparks = [];
    let sliced = 0;
    let lives = 3;
    let pointerDown = false;
    let spawnAcc = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;

    function spawnOrb() {
      const bomb = Math.random() < cfg.bombRate;
      const gold = !bomb && Math.random() < 0.15;
      const x = 44 + Math.random() * (W - 88);
      orbs.push({
        x,
        y: H + 20,
        vx: (W / 2 - x) * (0.007 + Math.random() * 0.008),
        vy: -(8.6 + Math.random() * 2.2),
        r: gold ? 16 : 20,
        bomb,
        gold,
        col: bomb ? "#e11d48" : gold ? "#facc15" : ["#38bdf8", "#22c55e", "#a855f7", "#f97316"][Math.floor(Math.random() * 4)],
        hit: false,
      });
    }

    function sliceAt(x, y) {
      if (!running || paused) return;
      trail.push({ x, y, life: 10 });
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        if (o.hit || Math.hypot(x - o.x, y - o.y) > o.r + 12) continue;
        o.hit = true;
        orbs.splice(i, 1);
        if (o.bomb) {
          lives -= 1;
          ctx.updateStat("lives", String(Math.max(0, lives)));
          global.ArcadeSound.boom();
          if (lives <= 0) {
            running = false;
            draw();
            ctx.onFail({ summary: `Hit too many bombs (${sliced}/${cfg.goalSlices} sliced)` });
            return;
          }
        } else {
          sliced += o.gold ? 2 : 1;
          global.ArcadeSound.match();
          for (let k = 0; k < 7; k++) {
            const a = Math.random() * Math.PI * 2;
            sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 16, col: o.col });
          }
          ctx.updateStat("slices", `${Math.min(cfg.goalSlices, sliced)}/${cfg.goalSlices}`);
          if (typeof ctx.updateProgress === "function") ctx.updateProgress(sliced / cfg.goalSlices, `${Math.min(cfg.goalSlices, sliced)} / ${cfg.goalSlices} Sliced`);
          if (sliced >= cfg.goalSlices) {
            running = false;
            draw();
            ctx.onWin({ stars: lives === 3 ? 3 : 2, summary: `Sliced ${sliced} targets (${lives} lives left)` });
            return;
          }
        }
      }
    }

    function step(dt, dtMs) {
      spawnAcc += dtMs;
      if (spawnAcc >= cfg.spawnMs) {
        spawnAcc = 0;
        spawnOrb();
      }
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.vy += 0.21 * dt;
        if (o.y > H + 34 && o.vy > 0) orbs.splice(i, 1);
      }
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= dt;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        sparks[i].x += sparks[i].vx * dt;
        sparks[i].y += sparks[i].vy * dt;
        sparks[i].life -= dt;
        if (sparks[i].life <= 0) sparks.splice(i, 1);
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);

      orbs.forEach((o) => {
        canvasCtx.fillStyle = o.col;
        canvasCtx.beginPath();
        canvasCtx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        canvasCtx.fill();
        canvasCtx.strokeStyle = o.bomb ? "#fda4af" : "rgba(255,255,255,0.45)";
        canvasCtx.lineWidth = 2;
        canvasCtx.stroke();
        if (o.bomb) {
          canvasCtx.fillStyle = "#ffffff";
          canvasCtx.font = "900 14px system-ui";
          canvasCtx.textAlign = "center";
          canvasCtx.fillText("✕", o.x, o.y + 5);
        }
      });

      if (trail.length > 1) {
        canvasCtx.strokeStyle = "#f8fafc";
        canvasCtx.lineWidth = 4;
        canvasCtx.lineCap = "round";
        canvasCtx.beginPath();
        canvasCtx.moveTo(trail[0].x, trail[0].y);
        trail.forEach((t) => canvasCtx.lineTo(t.x, t.y));
        canvasCtx.stroke();
      }

      sparks.forEach((s) => {
        canvasCtx.fillStyle = s.col;
        canvasCtx.fillRect(s.x - 2, s.y - 2, 4, 4);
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
      orbs = [];
      trail = [];
      sparks = [];
      sliced = 0;
      lives = 3;
      spawnAcc = 400;
      pointerDown = false;
      running = true;
      paused = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "slices", label: "Sliced", value: `0/${cfg.goalSlices}` },
        { key: "lives", label: "Lives", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const toPt = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
      };
      canvas.addEventListener("pointerdown", (e) => {
        pointerDown = true;
        const p = toPt(e);
        sliceAt(p.x, p.y);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!pointerDown && e.pointerType !== "mouse") return;
        const p = toPt(e);
        sliceAt(p.x, p.y);
      });
      canvas.addEventListener("pointerup", () => { pointerDown = false; });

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
    id: "blade-slicer",
    title: "Blade Slicer",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/blade-slicer.svg",
    summary: "Swipe rapidly across flying neon orbs & combos while dodging bombs.",
    levels: LEVELS,
    mount,
  });
})(window);
