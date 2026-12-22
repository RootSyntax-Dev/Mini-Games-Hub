(function (global) {
  "use strict";

  const W = 320;
  const H = 410;
  const LANES = [70, 160, 250];
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalCells = Math.min(42, 14 + Math.floor(idx * 0.56));
    const speed = Number((3.4 + idx * 0.065).toFixed(2));
    const spawnMs = Math.max(380, 740 - idx * 7);
    return {
      level,
      goalCells,
      speed,
      spawnMs,
      objective: `Collect ${goalCells} turbo energy cells across 3 highway lanes without crashing.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let lane = 1;
    let carX = LANES[1];
    let items = [];
    let collected = 0;
    let lives = 3;
    let spawnAcc = 0;
    let stripeOff = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;
    let touchStartX = 0;

    function shiftLane(dl) {
      if (!running || paused) return;
      const next = Math.max(0, Math.min(2, lane + dl));
      if (next !== lane) {
        lane = next;
        global.ArcadeSound.slide();
      }
    }

    function spawnRow() {
      const cellLane = Math.floor(Math.random() * 3);
      const blockLane = (cellLane + 1 + Math.floor(Math.random() * 2)) % 3;
      items.push({ lane: cellLane, y: -24, kind: "cell" });
      items.push({ lane: blockLane, y: -24, kind: "hazard" });
      if (cfg.level >= 22 && Math.random() < 0.4) {
        const extra = [0, 1, 2].find((l) => l !== cellLane && l !== blockLane);
        if (extra !== undefined) items.push({ lane: extra, y: -24, kind: "hazard" });
      }
    }

    function step(dt, dtMs) {
      stripeOff = (stripeOff + cfg.speed * 1.4 * dt) % 44;
      carX += (LANES[lane] - carX) * Math.min(1, 0.25 * dt);
      spawnAcc += dtMs;
      if (spawnAcc >= cfg.spawnMs) {
        spawnAcc = 0;
        spawnRow();
      }

      const carY = H - 56;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += cfg.speed * dt;
        const ix = LANES[it.lane];
        if (Math.abs(ix - carX) < 26 && Math.abs(it.y - carY) < 28) {
          items.splice(i, 1);
          if (it.kind === "cell") {
            collected += 1;
            global.ArcadeSound.score();
            ctx.updateStat("cells", `${collected}/${cfg.goalCells}`);
            if (typeof ctx.updateProgress === "function") ctx.updateProgress(collected / cfg.goalCells, `${collected} / ${cfg.goalCells} Cells`);
            if (collected >= cfg.goalCells) {
              running = false;
              draw();
              ctx.onWin({ stars: lives === 3 ? 3 : 2, summary: `Cleared ${cfg.goalCells} cells (${lives} shields)` });
              return;
            }
          } else {
            lives -= 1;
            ctx.updateStat("lives", String(Math.max(0, lives)));
            global.ArcadeSound.boom();
            if (lives <= 0) {
              running = false;
              draw();
              ctx.onFail({ summary: `Crashed at ${collected}/${cfg.goalCells} cells` });
              return;
            }
          }
          continue;
        }
        if (it.y > H + 30) items.splice(i, 1);
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);
      canvasCtx.fillStyle = "#111726";
      canvasCtx.fillRect(24, 0, W - 48, H);

      canvasCtx.strokeStyle = "#334155";
      canvasCtx.lineWidth = 3;
      canvasCtx.setLineDash([22, 22]);
      canvasCtx.lineDashOffset = -stripeOff;
      for (const lx of [115, 205]) {
        canvasCtx.beginPath();
        canvasCtx.moveTo(lx, 0);
        canvasCtx.lineTo(lx, H);
        canvasCtx.stroke();
      }
      canvasCtx.setLineDash([]);

      items.forEach((it) => {
        const ix = LANES[it.lane];
        if (it.kind === "cell") {
          canvasCtx.fillStyle = "#22c55e";
          canvasCtx.beginPath();
          canvasCtx.arc(ix, it.y, 12, 0, Math.PI * 2);
          canvasCtx.fill();
        } else {
          canvasCtx.fillStyle = "#e11d48";
          canvasCtx.fillRect(ix - 20, it.y - 12, 40, 24);
          canvasCtx.fillStyle = "#fda4af";
          canvasCtx.fillRect(ix - 14, it.y - 6, 28, 4);
        }
      });

      const carY = H - 56;
      canvasCtx.fillStyle = "#38bdf8";
      canvasCtx.fillRect(carX - 18, carY - 24, 36, 48);
      canvasCtx.fillStyle = "#0f172a";
      canvasCtx.fillRect(carX - 12, carY - 12, 24, 14);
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

    function onKeyDown(e) {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); shiftLane(-1); }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); shiftLane(1); }
    }

    function start() {
      if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      lane = 1;
      carX = LANES[1];
      items = [];
      collected = 0;
      lives = 3;
      spawnAcc = 400;
      running = true;
      paused = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "cells", label: "Cells", value: `0/${cfg.goalCells}` },
        { key: "lives", label: "Shields", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", (e) => {
        touchStartX = e.clientX;
      });
      canvas.addEventListener("pointerup", (e) => {
        const dx = e.clientX - touchStartX;
        if (Math.abs(dx) > 22) shiftLane(dx > 0 ? 1 : -1);
        else {
          const rect = canvas.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          if (x < carX - 24) shiftLane(-1);
          else if (x > carX + 24) shiftLane(1);
        }
      });

      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) return;
      const fitCanvas = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 340, height: 420 };
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        const scale = Math.min(vp.width / W, vp.height / H);
        const dw = Math.max(170, Math.min(340, Math.floor(W * scale)));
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
    id: "lane-dash",
    title: "Highway Lane Dash",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/lane-dash.svg",
    summary: "Switch across 3 high-speed lanes dodging blockers & grabbing turbo cells.",
    levels: LEVELS,
    mount,
  });
})(window);
