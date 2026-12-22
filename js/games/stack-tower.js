(function (global) {
  "use strict";

  const W = 340;
  const H = 400;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalFloors = Math.min(32, 10 + Math.floor(idx * 0.45));
    const speed = Number((2.2 + idx * 0.065).toFixed(2));
    return {
      level,
      goalFloors,
      speed,
      objective: `Stack ${goalFloors} precision layers cleanly without missing the tower base.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let stack = [];
    let mover = null;
    let debris = [];
    let perfectStreak = 0;
    let perfectTotal = 0;
    let camY = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;

    function layerColor(i) {
      const cols = ["#e11d48", "#f97316", "#eab308", "#22c55e", "#38bdf8", "#a855f7"];
      return cols[i % cols.length];
    }

    function spawnMover() {
      const top = stack[stack.length - 1];
      const idx = stack.length;
      const fromLeft = idx % 2 === 0;
      mover = {
        x: fromLeft ? 10 : W - top.w - 10,
        y: top.y - 20,
        w: top.w,
        dir: fromLeft ? 1 : -1,
        col: layerColor(idx),
      };
    }

    function dropBlock() {
      if (!running || paused || !mover) return;
      const top = stack[stack.length - 1];
      const left = Math.max(mover.x, top.x);
      const right = Math.min(mover.x + mover.w, top.x + top.w);
      const overlap = right - left;

      if (overlap <= 2) {
        debris.push({ x: mover.x, y: mover.y, w: mover.w, vy: 2, col: mover.col });
        mover = null;
        running = false;
        global.ArcadeSound.boom();
        draw();
        ctx.onFail({ summary: `Missed tower at floor ${stack.length - 1}/${cfg.goalFloors}` });
        return;
      }

      if (Math.abs(mover.x - top.x) <= 4) {
        perfectStreak += 1;
        perfectTotal += 1;
        stack.push({ x: top.x, y: mover.y, w: top.w, col: mover.col });
        global.ArcadeSound.match();
      } else {
        perfectStreak = 0;
        const cutW = mover.w - overlap;
        const cutX = mover.x < top.x ? mover.x : right;
        debris.push({ x: cutX, y: mover.y, w: cutW, vy: 1.5, col: mover.col });
        stack.push({ x: left, y: mover.y, w: overlap, col: mover.col });
        global.ArcadeSound.click();
      }

      const floorsBuilt = stack.length - 1;
      ctx.updateStat("floors", `${floorsBuilt}/${cfg.goalFloors}`);
      if (typeof ctx.updateProgress === "function") ctx.updateProgress(floorsBuilt / cfg.goalFloors, `${floorsBuilt} / ${cfg.goalFloors} Floors`);

      if (floorsBuilt >= cfg.goalFloors) {
        mover = null;
        running = false;
        draw();
        ctx.onWin({ stars: perfectTotal >= Math.floor(cfg.goalFloors * 0.4) ? 3 : 2, summary: `Built ${cfg.goalFloors}-floor tower (${perfectTotal} perfect)` });
        return;
      }
      spawnMover();
    }

    function step(dt) {
      if (mover) {
        const spd = cfg.speed + (stack.length - 1) * 0.04;
        mover.x += mover.dir * spd * dt;
        if (mover.x <= 6) { mover.x = 6; mover.dir = 1; }
        if (mover.x + mover.w >= W - 6) { mover.x = W - 6 - mover.w; mover.dir = -1; }
      }
      const targetCam = Math.max(0, (stack.length - 8) * 20);
      camY += (targetCam - camY) * Math.min(1, 0.14 * dt);
      for (let i = debris.length - 1; i >= 0; i--) {
        debris[i].y += debris[i].vy * dt;
        debris[i].vy += 0.25 * dt;
        if (debris[i].y - camY > H + 40) debris.splice(i, 1);
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);
      canvasCtx.save();
      canvasCtx.translate(0, camY);

      stack.forEach((b) => {
        canvasCtx.fillStyle = b.col;
        canvasCtx.fillRect(b.x, b.y, b.w, 18);
        canvasCtx.fillStyle = "rgba(255,255,255,0.22)";
        canvasCtx.fillRect(b.x, b.y, b.w, 4);
      });
      if (mover) {
        canvasCtx.fillStyle = mover.col;
        canvasCtx.fillRect(mover.x, mover.y, mover.w, 18);
        canvasCtx.strokeStyle = "#f8fafc";
        canvasCtx.strokeRect(mover.x, mover.y, mover.w, 18);
      }
      debris.forEach((d) => {
        canvasCtx.fillStyle = d.col;
        canvasCtx.globalAlpha = 0.7;
        canvasCtx.fillRect(d.x, d.y, d.w, 16);
        canvasCtx.globalAlpha = 1;
      });
      canvasCtx.restore();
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
      if (!paused && running && (e.key === " " || e.key === "ArrowDown" || e.key === "Enter")) {
        e.preventDefault();
        dropBlock();
      }
    }

    function start() {
      if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      stack = [{ x: W / 2 - 75, y: H - 42, w: 150, col: "#e11d48" }];
      debris = [];
      perfectStreak = 0;
      perfectTotal = 0;
      camY = 0;
      running = true;
      paused = false;
      spawnMover();
      container.innerHTML = "";

      ctx.initStats([
        { key: "floors", label: "Height", value: `0/${cfg.goalFloors}` },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", () => dropBlock());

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
    id: "stack-tower",
    title: "3D Stack Tower",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/stack-tower.svg",
    summary: "Time one-tap drops to align & stack razor-sharp tower blocks skyward.",
    levels: LEVELS,
    mount,
  });
})(window);
