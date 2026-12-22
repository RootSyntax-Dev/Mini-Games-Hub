(function (global) {
  "use strict";

  const W = 340;
  const H = 400;
  const SEGS = 8;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalFloors = Math.min(40, 12 + Math.floor(idx * 0.58));
    const hazardCount = Math.min(3, 1 + Math.floor(idx / 16));
    const gravity = Number((0.26 + idx * 0.002).toFixed(3));
    return {
      level,
      goalFloors,
      hazardCount,
      gravity,
      objective: `Rotate tower rings to drop past ${goalFloors} platforms without hitting red hazards.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let rings = [];
    let rot = 0;
    let ballY = 92;
    let ballVy = 0;
    let camY = 0;
    let dropped = 0;
    let comboDrop = 0;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;
    let dragX = null;
    let keys = { left: false, right: false };

    function makeRing(index) {
      const cells = Array(SEGS).fill("safe");
      const gapStart = Math.floor(Math.random() * SEGS);
      cells[gapStart] = "gap";
      cells[(gapStart + 1) % SEGS] = "gap";
      let placed = 0;
      for (let t = 0; t < 12 && placed < cfg.hazardCount; t++) {
        const i = Math.floor(Math.random() * SEGS);
        if (cells[i] === "safe") { cells[i] = "hazard"; placed += 1; }
      }
      return { idx: index, y: 150 + index * 78, cells, cleared: false };
    }

    function currentSegAtFront() {
      const norm = ((-rot % SEGS) + SEGS) % SEGS;
      return Math.floor(norm + 0.5) % SEGS;
    }

    function step(dt) {
      if (keys.left) rot -= 0.09 * dt;
      if (keys.right) rot += 0.09 * dt;

      ballVy += cfg.gravity * dt;
      ballY += ballVy * dt;

      const curRing = rings.find((r) => !r.cleared && Math.abs(ballY + 10 - r.y) < 12 && ballVy > 0);
      if (curRing) {
        const segType = curRing.cells[currentSegAtFront()];
        if (segType === "gap") {
          curRing.cleared = true;
          comboDrop += 1;
          dropped += 1;
          global.ArcadeSound.score();
          ctx.updateStat("drops", `${dropped}/${cfg.goalFloors}`);
          if (typeof ctx.updateProgress === "function") ctx.updateProgress(dropped / cfg.goalFloors, `${dropped} / ${cfg.goalFloors} Floors`);
          if (dropped >= cfg.goalFloors) {
            running = false;
            draw();
            ctx.onWin({ stars: 3, summary: `Cleared ${cfg.goalFloors} helix rings!` });
            return;
          }
          rings.push(makeRing(rings[rings.length - 1].idx + 1));
        } else if (comboDrop >= 2) {
          curRing.cleared = true;
          comboDrop = 0;
          dropped += 1;
          ballY = curRing.y - 10;
          ballVy = -5.6;
          global.ArcadeSound.bonk();
          ctx.updateStat("drops", `${dropped}/${cfg.goalFloors}`);
          if (typeof ctx.updateProgress === "function") ctx.updateProgress(dropped / cfg.goalFloors, `${dropped} / ${cfg.goalFloors} Floors`);
          if (dropped >= cfg.goalFloors) {
            running = false;
            draw();
            ctx.onWin({ stars: 3, summary: `Smashed ${cfg.goalFloors} helix rings!` });
            return;
          }
          rings.push(makeRing(rings[rings.length - 1].idx + 1));
        } else if (segType === "hazard") {
          running = false;
          global.ArcadeSound.boom();
          draw();
          ctx.onFail({ summary: `Hit red sector at ${dropped}/${cfg.goalFloors}` });
          return;
        } else {
          comboDrop = 0;
          ballY = curRing.y - 10;
          ballVy = -5.6;
          global.ArcadeSound.bounce(1);
        }
      }

      const targetCam = Math.max(0, ballY - 120);
      camY += (targetCam - camY) * Math.min(1, 0.16 * dt);
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);
      canvasCtx.save();
      canvasCtx.translate(0, -camY);

      // Central tower spine
      canvasCtx.fillStyle = "#161d2e";
      canvasCtx.fillRect(W / 2 - 24, camY - 20, 48, H + 40);

      rings.forEach((ring) => {
        if (ring.cleared || ring.y < camY - 30 || ring.y > camY + H + 30) return;
        for (let s = 0; s < SEGS; s++) {
          const type = ring.cells[s];
          if (type === "gap") continue;
          const phase = (s + rot) * ((Math.PI * 2) / SEGS);
          const depth = Math.cos(phase);
          if (depth < -0.25) continue;
          const x = W / 2 + Math.sin(phase) * 92;
          const width = 46;
          canvasCtx.fillStyle = type === "hazard" ? "#e11d48" : comboDrop >= 2 ? "#facc15" : "#38bdf8";
          canvasCtx.globalAlpha = 0.45 + 0.55 * Math.max(0, depth);
          canvasCtx.fillRect(x - width / 2, ring.y - 6, width, 12);
        }
      });
      canvasCtx.globalAlpha = 1;

      canvasCtx.fillStyle = comboDrop >= 2 ? "#facc15" : "#f8fafc";
      canvasCtx.beginPath();
      canvasCtx.arc(W / 2, ballY, 10, 0, Math.PI * 2);
      canvasCtx.fill();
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
      rot = 0;
      ballY = 92;
      ballVy = 0;
      camY = 0;
      dropped = 0;
      comboDrop = 0;
      running = true;
      paused = false;
      rings = Array.from({ length: 8 }, (_, i) => makeRing(i));
      container.innerHTML = "";

      ctx.initStats([
        { key: "drops", label: "Floors", value: `0/${cfg.goalFloors}` },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", (e) => { dragX = e.clientX; });
      canvas.addEventListener("pointermove", (e) => {
        if (dragX === null || paused || !running) return;
        const dx = e.clientX - dragX;
        dragX = e.clientX;
        rot += dx * 0.028;
      });
      canvas.addEventListener("pointerup", () => { dragX = null; });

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
    id: "helix-drop",
    title: "Helix Drop",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/helix-drop.svg",
    summary: "Rotate 3D helix ring gaps cleanly to guide the bouncing orb downward.",
    levels: LEVELS,
    mount,
  });
})(window);
