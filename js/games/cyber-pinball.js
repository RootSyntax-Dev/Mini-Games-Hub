(function (global) {
  "use strict";

  const W = 320;
  const H = 420;
  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goalScore = 600 + idx * 140;
    const gravity = Number((0.15 + idx * 0.0012).toFixed(3));
    return {
      level,
      goalScore,
      gravity,
      objective: `Hit bumpers & targets to score ${goalScore} pts across 3 pinballs.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let ball = null;
    let ballsLeft = 3;
    let score = 0;
    let flipL = false;
    let flipR = false;
    let bumpers = [];
    let targets = [];
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;

    function launchBall() {
      ball = { x: W - 24, y: H - 58, vx: -1.8 - Math.random() * 1.4, vy: -9.8, r: 7 };
      global.ArcadeSound.flap();
    }

    function addScore(pts) {
      score += pts;
      ctx.updateStat("score", `${score}/${cfg.goalScore}`);
      if (typeof ctx.updateProgress === "function") ctx.updateProgress(score / cfg.goalScore, `${Math.min(cfg.goalScore, score)} / ${cfg.goalScore} Pts`);
      if (score >= cfg.goalScore) {
        running = false;
        draw();
        ctx.onWin({ stars: ballsLeft === 3 ? 3 : ballsLeft === 2 ? 2 : 1, summary: `Scored ${score} pts (${ballsLeft} balls left)` });
      }
    }

    function step(dt) {
      if (!ball) return;
      ball.vy += cfg.gravity * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vx *= 0.998;

      if (ball.x - ball.r < 12) { ball.x = 12 + ball.r; ball.vx = Math.abs(ball.vx) * 0.9; }
      if (ball.x + ball.r > W - 12) { ball.x = W - 12 - ball.r; ball.vx = -Math.abs(ball.vx) * 0.9; }
      if (ball.y - ball.r < 14) { ball.y = 14 + ball.r; ball.vy = Math.abs(ball.vy) * 0.85; }

      // Sloped drain guides at bottom corners
      if (ball.y > H - 90 && ball.y < H - 40) {
        if (ball.x < 78) { ball.vx += 0.35 * dt; ball.vy -= 0.1 * dt; }
        if (ball.x > W - 78) { ball.vx -= 0.35 * dt; ball.vy -= 0.1 * dt; }
      }

      // Bumpers
      for (const b of bumpers) {
        const dx = ball.x - b.x, dy = ball.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < b.r + ball.r) {
          const nx = dx / d, ny = dy / d;
          ball.x = b.x + nx * (b.r + ball.r + 1);
          ball.y = b.y + ny * (b.r + ball.r + 1);
          ball.vx = nx * 5.8;
          ball.vy = ny * 5.8;
          b.lit = 10;
          global.ArcadeSound.bounce(3);
          addScore(50);
          if (!running) return;
        }
        if (b.lit > 0) b.lit -= dt;
      }

      // Drop targets
      targets.forEach((t) => {
        if (!t.down && Math.abs(ball.x - t.x) < 16 && Math.abs(ball.y - t.y) < 12) {
          t.down = true;
          ball.vy *= -0.9;
          global.ArcadeSound.match();
          addScore(150);
          if (targets.every((x) => x.down)) {
            targets.forEach((x) => { x.down = false; });
            addScore(200);
          }
        }
      });
      if (!running) return;

      // Dual Flippers
      const fy = H - 44;
      if (ball.vy > 0 && ball.y + ball.r >= fy - 8 && ball.y - ball.r <= fy + 10) {
        const onLeft = ball.x >= 72 && ball.x <= 146;
        const onRight = ball.x >= W - 146 && ball.x <= W - 72;
        if ((onLeft && flipL) || (onRight && flipR)) {
          const rel = onLeft ? (ball.x - 105) / 40 : (ball.x - (W - 105)) / 40;
          ball.vx = rel * 4.5 + (onLeft ? 1.4 : -1.4);
          ball.vy = -9.2;
          ball.y = fy - 9 - ball.r;
          global.ArcadeSound.bonk();
        } else if (onLeft || onRight) {
          ball.vy = -Math.max(3.8, Math.abs(ball.vy) * 0.58);
          ball.vx += onLeft ? 1.4 : -1.4;
          ball.y = fy - 9 - ball.r;
          global.ArcadeSound.ui();
        }
      }

      if (ball.y > H + 20) {
        ballsLeft -= 1;
        ctx.updateStat("balls", String(Math.max(0, ballsLeft)));
        global.ArcadeSound.oops();
        if (ballsLeft <= 0) {
          running = false;
          draw();
          ctx.onFail({ summary: `Drained all 3 balls (${score}/${cfg.goalScore} pts)` });
          return;
        }
        launchBall();
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#080b12";
      canvasCtx.fillRect(0, 0, W, H);

      canvasCtx.strokeStyle = "#263147";
      canvasCtx.lineWidth = 4;
      canvasCtx.strokeRect(10, 10, W - 20, H - 14);

      bumpers.forEach((b) => {
        canvasCtx.fillStyle = b.lit > 0 ? "#fde047" : b.col;
        canvasCtx.beginPath();
        canvasCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        canvasCtx.fill();
      });

      targets.forEach((t) => {
        canvasCtx.fillStyle = t.down ? "#1e293b" : "#22c55e";
        canvasCtx.fillRect(t.x - 14, t.y - 4, 28, 8);
      });

      const fy = H - 44;
      canvasCtx.lineWidth = 9;
      canvasCtx.lineCap = "round";
      canvasCtx.strokeStyle = flipL ? "#fb7185" : "#e11d48";
      canvasCtx.beginPath();
      canvasCtx.moveTo(74, fy);
      canvasCtx.lineTo(142, flipL ? fy - 18 : fy + 8);
      canvasCtx.stroke();

      canvasCtx.strokeStyle = flipR ? "#7dd3fc" : "#38bdf8";
      canvasCtx.beginPath();
      canvasCtx.moveTo(W - 74, fy);
      canvasCtx.lineTo(W - 142, flipR ? fy - 18 : fy + 8);
      canvasCtx.stroke();

      if (ball) {
        canvasCtx.fillStyle = "#f8fafc";
        canvasCtx.beginPath();
        canvasCtx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        canvasCtx.fill();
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
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "z") { e.preventDefault(); flipL = down; }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "/") { e.preventDefault(); flipR = down; }
    }
    const downFn = (e) => onKey(e, true);
    const upFn = (e) => onKey(e, false);

    function start() {
      if (rafId !== null && typeof global.cancelAnimationFrame === "function") global.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = 0;
      ballsLeft = 3;
      score = 0;
      flipL = false;
      flipR = false;
      running = true;
      paused = false;
      bumpers = [
        { x: 105, y: 120, r: 22, col: "#e11d48", lit: 0 },
        { x: 215, y: 120, r: 22, col: "#38bdf8", lit: 0 },
        { x: 160, y: 195, r: 24, col: "#facc15", lit: 0 },
      ];
      targets = [
        { x: 90, y: 55, down: false },
        { x: 160, y: 55, down: false },
        { x: 230, y: 55, down: false },
      ];
      launchBall();
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Score", value: `0/${cfg.goalScore}` },
        { key: "balls", label: "Balls", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.addEventListener("pointerdown", (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * W;
        if (x < W / 2) flipL = true;
        else flipR = true;
      });
      canvas.addEventListener("pointerup", () => { flipL = false; flipR = false; });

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
    id: "cyber-pinball",
    title: "Cyber Pinball",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/cyber-pinball.svg",
    summary: "Dual-flipper neon pinball table with bumpers, drop targets & multipliers.",
    levels: LEVELS,
    mount,
  });
})(window);
