(function (global) {
  "use strict";

  const W = 360;
  const H = 430;

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goal = Math.min(60, 24 + Math.floor(idx * 0.75));
    const meteorSpeed = Number((1.75 + idx * 0.036).toFixed(2));
    const spawnMs = Math.max(360, 780 - idx * 8);
    const hasBoss = level >= 15 && level % 5 === 0;
    return {
      level,
      goal,
      meteorSpeed,
      spawnMs,
      hasBoss,
      objective: `Survive 3 waves & blast ${goal} meteors${hasBoss ? " + Boss Meteor" : ""} (3 shields).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let shipX = W / 2;
    let lives = 3;
    let destroyed = 0;
    let bullets = [];
    let meteors = [];
    let particles = [];
    let stars = [];
    let keys = { left: false, right: false };
    let fireAcc = 0;
    let spawnAcc = 0;
    let bossSpawned = false;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let canvasCtx = null;

    function initStars() {
      stars = Array.from({ length: 34 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.8 + Math.random() * 1.4,
        v: 0.4 + Math.random() * 0.9,
      }));
    }

    function spawnMeteor(isBoss) {
      if (isBoss) {
        meteors.push({ x: W / 2, y: -32, r: 28, hp: 6, maxHp: 6, speed: cfg.meteorSpeed * 0.58, boss: true, rot: 0 });
        return;
      }
      const tough = cfg.level >= 12 && Math.random() < 0.25;
      const r = tough ? 19 : 13 + Math.random() * 4;
      meteors.push({
        x: r + 8 + Math.random() * (W - (r + 8) * 2),
        y: -r - 6,
        r,
        hp: tough ? 2 : 1,
        maxHp: tough ? 2 : 1,
        speed: cfg.meteorSpeed * (0.85 + Math.random() * 0.38),
        boss: false,
        rot: Math.random() * Math.PI * 2,
      });
    }

    function spawnBurst(x, y, col) {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        particles.push({ x, y, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, life: 14, col });
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#0a0c10";
      canvasCtx.fillRect(0, 0, W, H);

      canvasCtx.fillStyle = "#475569";
      for (const st of stars) {
        canvasCtx.beginPath();
        canvasCtx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      // Plasma bolts
      canvasCtx.fillStyle = "#38bdf8";
      for (const b of bullets) {
        canvasCtx.fillRect(b.x - 2, b.y - 8, 4, 12);
      }

      // Meteors
      for (const m of meteors) {
        canvasCtx.save();
        canvasCtx.translate(m.x, m.y);
        canvasCtx.rotate(m.rot);
        canvasCtx.fillStyle = m.boss ? "#7f1d1d" : m.hp > 1 ? "#334155" : "#1f2937";
        canvasCtx.strokeStyle = m.boss ? "#e11d48" : m.hp > 1 ? "#f59e0b" : "#94a3b8";
        canvasCtx.lineWidth = 2;
        canvasCtx.beginPath();
        const sides = 7;
        for (let i = 0; i < sides; i++) {
          const ang = (Math.PI * 2 * i) / sides;
          const rr = m.r * (i % 2 === 0 ? 1 : 0.82);
          if (i === 0) canvasCtx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else canvasCtx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        canvasCtx.closePath();
        canvasCtx.fill();
        canvasCtx.stroke();
        canvasCtx.restore();
        if (m.maxHp > 1) {
          canvasCtx.fillStyle = "#f8fafc";
          canvasCtx.font = "800 10px Segoe UI, sans-serif";
          canvasCtx.textAlign = "center";
          canvasCtx.fillText(String(m.hp), m.x, m.y + 4);
        }
      }

      // Particles
      for (const p of particles) {
        canvasCtx.fillStyle = p.col;
        canvasCtx.globalAlpha = Math.max(0, p.life / 14);
        canvasCtx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
      canvasCtx.globalAlpha = 1;

      // Player Starfighter
      const sy = H - 34;
      canvasCtx.fillStyle = "#e11d48";
      canvasCtx.beginPath();
      canvasCtx.moveTo(shipX, sy - 16);
      canvasCtx.lineTo(shipX + 16, sy + 12);
      canvasCtx.lineTo(shipX + 5, sy + 8);
      canvasCtx.lineTo(shipX - 5, sy + 8);
      canvasCtx.lineTo(shipX - 16, sy + 12);
      canvasCtx.closePath();
      canvasCtx.fill();

      canvasCtx.fillStyle = "#38bdf8";
      canvasCtx.beginPath();
      canvasCtx.arc(shipX, sy - 2, 4, 0, Math.PI * 2);
      canvasCtx.fill();
    }

    function step(dt, dtMs) {
      for (const st of stars) {
        st.y += st.v * dt;
        if (st.y > H) { st.y = 0; st.x = Math.random() * W; }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      if (keys.left) shipX -= 5.2 * dt;
      if (keys.right) shipX += 5.2 * dt;
      shipX = Math.max(20, Math.min(W - 20, shipX));

      fireAcc += dtMs;
      if (fireAcc >= 195) {
        fireAcc = 0;
        bullets.push({ x: shipX, y: H - 52 });
      }

      spawnAcc += dtMs;
      if (spawnAcc >= cfg.spawnMs) {
        spawnAcc = 0;
        if (cfg.hasBoss && !bossSpawned && destroyed >= Math.floor(cfg.goal * 0.7)) {
          bossSpawned = true;
          spawnMeteor(true);
        } else {
          spawnMeteor(false);
        }
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= 7.8 * dt;
        if (bullets[i].y < -15) bullets.splice(i, 1);
      }

      const sy = H - 34;
      for (let mi = meteors.length - 1; mi >= 0; mi--) {
        const m = meteors[mi];
        m.y += m.speed * dt;
        m.rot += 0.025 * dt;

        // Check bullet hits
        let dead = false;
        for (let bi = bullets.length - 1; bi >= 0; bi--) {
          const b = bullets[bi];
          if (Math.hypot(b.x - m.x, b.y - m.y) < m.r + 5) {
            bullets.splice(bi, 1);
            m.hp -= 1;
            if (m.hp <= 0) {
              dead = true;
              destroyed += m.boss ? 3 : 1;
              spawnBurst(m.x, m.y, m.boss ? "#e11d48" : "#f59e0b");
              global.ArcadeSound.bonk();
              ctx.updateStat("hits", `${Math.min(cfg.goal, destroyed)}/${cfg.goal}`);
              if (typeof ctx.updateProgress === "function") {
                const wave = Math.min(3, 1 + Math.floor((Math.min(cfg.goal, destroyed) / cfg.goal) * 3));
                ctx.updateProgress(destroyed / cfg.goal, `Wave ${wave} / 3 · ${Math.min(cfg.goal, destroyed)} / ${cfg.goal} Meteors`);
              }
              if (destroyed >= cfg.goal) {
                running = false;
                draw();
                ctx.onWin({ stars: lives === 3 ? 3 : lives === 2 ? 2 : 1, summary: `Cleared ${cfg.goal} meteors (${lives} shields left)` });
                return;
              }
              break;
            } else {
              global.ArcadeSound.click();
            }
          }
        }
        if (dead) { meteors.splice(mi, 1); continue; }

        // Check ship collision or breach
        const hitShip = Math.hypot(m.x - shipX, m.y - sy) < m.r + 13;
        if (hitShip || m.y - m.r > H) {
          meteors.splice(mi, 1);
          lives -= 1;
          ctx.updateStat("lives", String(Math.max(0, lives)));
          spawnBurst(shipX, sy, "#e11d48");
          global.ArcadeSound.boom();
          if (lives <= 0) {
            running = false;
            draw();
            ctx.onFail({ summary: `Shields depleted at ${destroyed}/${cfg.goal} meteors` });
            return;
          }
        }
      }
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

    function onKey(e, down) {
      if (paused) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); keys.left = down; }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); keys.right = down; }
      if (down && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        if (typeof ctx.requestPause === "function") ctx.requestPause();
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
      shipX = W / 2;
      lives = 3;
      destroyed = 0;
      bullets = [];
      meteors = [];
      particles = [];
      fireAcc = 0;
      spawnAcc = 0;
      bossSpawned = false;
      running = true;
      paused = false;
      lastTs = 0;
      initStars();
      container.innerHTML = "";

      ctx.initStats([
        { key: "hits", label: "Blasted", value: `0/${cfg.goal}` },
        { key: "lives", label: "Shields", value: "3" },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const moveShip = (clientX) => {
        if (paused) return;
        const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, width: W };
        const px = ((clientX - rect.left) / (rect.width || W)) * W;
        shipX = Math.max(20, Math.min(W - 20, px));
      };
      canvas.addEventListener("pointermove", (e) => moveShip(e.clientX));
      canvas.addEventListener("pointerdown", (e) => moveShip(e.clientX));

      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) {
        container.innerHTML = `<div class="view-sub">Canvas unavailable in this browser context.</div>`;
        return;
      }

      function fitCanvas() {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 340, height: 460 };
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        const scale = Math.min(vp.width / W, vp.height / H);
        const dispW = Math.max(200, Math.min(400, Math.floor(W * scale)));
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
      pause: () => { paused = true; },
      resume: () => { paused = false; lastTs = 0; },
      unmount: () => {
        stopLoop();
        global.removeEventListener("keydown", downFn);
        global.removeEventListener("keyup", upFn);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "space-blitz",
    title: "Asteroid Dodge",
    category: "Space Shooter",
    group: "arcade",
    cover: "assets/covers/space-blitz.svg",
    summary: "50 starfighter stages dodging & blasting meteor storms + boss waves.",
    levels: LEVELS,
    mount,
  });
})(window);
