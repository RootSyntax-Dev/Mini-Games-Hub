(function (global) {
  "use strict";

  const GRID = 16;
  const CELL = 20;
  const CANVAS_SIZE = GRID * CELL;

  const WALL_PRESETS = [
    [],
    [[4, 4], [4, 11], [11, 4], [11, 11]],
    [[6, 4], [6, 5], [6, 10], [6, 11], [10, 4], [10, 11]],
    [[3, 7], [4, 7], [11, 7], [12, 7], [7, 3], [7, 12]],
    [[4, 4], [4, 5], [11, 10], [11, 11], [4, 11], [11, 4], [6, 7]],
    [[3, 3], [3, 4], [4, 3], [3, 12], [3, 11], [4, 12], [12, 3], [12, 12], [6, 9], [10, 6]],
  ];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goal = Math.min(35, 12 + Math.floor(idx * 0.48));
    const speedMs = Math.max(76, 152 - Math.floor(idx * 1.5));
    const presetIdx = level <= 12 ? 0 : Math.min(WALL_PRESETS.length - 1, 1 + Math.floor((level - 13) / 8));
    return {
      level,
      goal,
      speedMs,
      walls: WALL_PRESETS[presetIdx],
      objective: `Collect ${goal} energy orbs${presetIdx > 0 ? " avoiding arena barriers" : ""}.`,
    };
  });

  function roundBox(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const wallSet = new Set(cfg.walls.map(([r, c]) => `${r},${c}`));
    let snake = [];
    let dir = { x: 1, y: 0 };
    let dirQueue = [];
    let food = { x: 10, y: 8 };
    let goldOrb = null;
    let particles = [];
    let eaten = 0;
    let awaitingStart = true;
    let running = true;
    let paused = false;
    let rafId = null;
    let lastTick = 0;
    let pulsePhase = 0;
    let canvasCtx = null;
    let startX = 0;
    let startY = 0;

    function findFreeCell(exclude) {
      const occupied = new Set(snake.map((s) => `${s.y},${s.x}`));
      wallSet.forEach((w) => occupied.add(w));
      if (exclude) occupied.add(`${exclude.y},${exclude.x}`);
      const free = [];
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (!occupied.has(`${r},${c}`)) free.push({ x: c, y: r });
        }
      }
      return free[Math.floor(Math.random() * free.length)] || { x: 0, y: 0 };
    }

    function spawnFood() {
      food = findFreeCell(goldOrb);
      if (!goldOrb && eaten > 0 && eaten % 4 === 0 && cfg.goal - eaten >= 2) {
        const spot = findFreeCell(food);
        goldOrb = { x: spot.x, y: spot.y, ttl: 28 };
      }
    }

    function spawnBurst(cx, cy) {
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * (1.8 + Math.random()),
          vy: Math.sin(ang) * (1.8 + Math.random()),
          life: 14,
        });
      }
    }

    function draw() {
      if (!canvasCtx) return;
      canvasCtx.fillStyle = "#0a0c10";
      canvasCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Subtle grid lines
      canvasCtx.strokeStyle = "rgba(255,255,255,0.035)";
      canvasCtx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        canvasCtx.beginPath();
        canvasCtx.moveTo(i * CELL, 0);
        canvasCtx.lineTo(i * CELL, CANVAS_SIZE);
        canvasCtx.stroke();
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, i * CELL);
        canvasCtx.lineTo(CANVAS_SIZE, i * CELL);
        canvasCtx.stroke();
      }

      // Barriers
      cfg.walls.forEach(([r, c]) => {
        canvasCtx.fillStyle = "#334155";
        roundBox(canvasCtx, c * CELL + 1.5, r * CELL + 1.5, CELL - 3, CELL - 3, 4);
      });

      // Pulsing orb + aura
      pulsePhase += 0.14;
      const pulse = 1 + Math.sin(pulsePhase) * 0.14;
      const fx = food.x * CELL + CELL / 2;
      const fy = food.y * CELL + CELL / 2;
      canvasCtx.fillStyle = "rgba(234, 179, 8, 0.2)";
      canvasCtx.beginPath();
      canvasCtx.arc(fx, fy, CELL * 0.48 * pulse, 0, Math.PI * 2);
      canvasCtx.fill();

      canvasCtx.fillStyle = "#eab308";
      canvasCtx.beginPath();
      canvasCtx.arc(fx, fy, CELL * 0.32, 0, Math.PI * 2);
      canvasCtx.fill();

      if (goldOrb) {
        const gx = goldOrb.x * CELL + CELL / 2;
        const gy = goldOrb.y * CELL + CELL / 2;
        canvasCtx.fillStyle = "rgba(56, 189, 248, 0.28)";
        canvasCtx.beginPath();
        canvasCtx.arc(gx, gy, CELL * 0.48 * pulse, 0, Math.PI * 2);
        canvasCtx.fill();
        canvasCtx.fillStyle = "#38bdf8";
        canvasCtx.beginPath();
        canvasCtx.arc(gx, gy, CELL * 0.34, 0, Math.PI * 2);
        canvasCtx.fill();
      }

      // Snake body (rounded + gradient depth + directional eyes)
      for (let i = snake.length - 1; i >= 0; i--) {
        const seg = snake[i];
        const isHead = i === 0;
        const inset = isHead ? 1 : i === snake.length - 1 ? 3 : 2;
        canvasCtx.fillStyle = isHead ? "#4ade80" : i % 2 === 0 ? "#22c55e" : "#16a34a";
        roundBox(
          canvasCtx,
          seg.x * CELL + inset,
          seg.y * CELL + inset,
          CELL - inset * 2,
          CELL - inset * 2,
          isHead ? 6 : 5
        );

        if (isHead) {
          canvasCtx.fillStyle = "#090b10";
          const cx = seg.x * CELL + CELL / 2;
          const cy = seg.y * CELL + CELL / 2;
          const ex = dir.x * 4;
          const ey = dir.y * 4;
          const ox = dir.y !== 0 ? 4 : 0;
          const oy = dir.x !== 0 ? 4 : 0;
          canvasCtx.beginPath();
          canvasCtx.arc(cx + ex + ox, cy + ey + oy, 1.9, 0, Math.PI * 2);
          canvasCtx.arc(cx + ex - ox, cy + ey - oy, 1.9, 0, Math.PI * 2);
          canvasCtx.fill();
        }
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        canvasCtx.fillStyle = `rgba(250, 204, 21, ${p.life / 14})`;
        canvasCtx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
        if (p.life <= 0) particles.splice(i, 1);
      }

      if (awaitingStart || paused) {
        canvasCtx.fillStyle = "rgba(10, 12, 16, 0.58)";
        canvasCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        canvasCtx.fillStyle = "#f3f5f8";
        canvasCtx.font = "700 13px Segoe UI, sans-serif";
        canvasCtx.textAlign = "center";
        canvasCtx.fillText(
          paused ? "PAUSED — Press Space to Resume" : "Press Arrow / WASD / Swipe to Start",
          CANVAS_SIZE / 2,
          CANVAS_SIZE / 2 + 44
        );
      }
    }

    function step() {
      if (dirQueue.length > 0) {
        dir = dirQueue.shift();
      }
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      const hitWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
      const hitBarrier = wallSet.has(`${head.y},${head.x}`);
      const willEat = head.x === food.x && head.y === food.y;
      const willEatGold = Boolean(goldOrb && head.x === goldOrb.x && head.y === goldOrb.y);
      const bodyCheck = willEat || willEatGold ? snake : snake.slice(0, -1);
      const hitSelf = bodyCheck.some((seg) => seg.x === head.x && seg.y === head.y);

      if (hitWall || hitBarrier || hitSelf) {
        running = false;
        global.ArcadeSound.boom();
        draw();
        ctx.onFail({ summary: `Collected ${eaten}/${cfg.goal} orbs before crash` });
        return;
      }

      snake.unshift(head);
      if (willEat || willEatGold) {
        eaten = Math.min(cfg.goal, eaten + (willEatGold ? 2 : 1));
        if (willEatGold) {
          spawnBurst(goldOrb.x * CELL + CELL / 2, goldOrb.y * CELL + CELL / 2);
          goldOrb = null;
          global.ArcadeSound.match();
        } else {
          spawnBurst(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2);
          global.ArcadeSound.score();
          spawnFood();
        }
        ctx.updateStat("orbs", `${eaten}/${cfg.goal}`);
        if (typeof ctx.updateProgress === "function") {
          ctx.updateProgress(eaten / cfg.goal, `${eaten} / ${cfg.goal} Orbs`);
        }
        if (eaten >= cfg.goal) {
          running = false;
          draw();
          ctx.onWin({ stars: 3, summary: `Collected all ${cfg.goal} orbs!` });
          return;
        }
      } else {
        snake.pop();
        if (goldOrb) {
          goldOrb.ttl -= 1;
          if (goldOrb.ttl <= 0) goldOrb = null;
        }
      }
      draw();
    }

    function loop(ts) {
      if (!running) return;
      if (!paused && !awaitingStart) {
        if (ts - lastTick >= cfg.speedMs) {
          lastTick = ts;
          step();
        } else {
          draw();
        }
      }
      if (running) rafId = global.requestAnimationFrame(loop);
    }

    function enqueueDirection(nx, ny) {
      if (!running || paused) return;
      if (awaitingStart) {
        awaitingStart = false;
        lastTick = 0;
      }
      const ref = dirQueue.length > 0 ? dirQueue[dirQueue.length - 1] : dir;
      if ((ref.x === nx && ref.y === ny) || (ref.x === -nx && ref.y === -ny)) return;
      if (dirQueue.length < 2) {
        dirQueue.push({ x: nx, y: ny });
      }
    }

    function onKeyDown(e) {
      if (e.key === " " || e.key === "p" || e.key === "P") {
        if (!running) return;
        e.preventDefault();
        if (awaitingStart) awaitingStart = false;
        else if (typeof ctx.requestPause === "function") ctx.requestPause();
        else { paused = !paused; draw(); }
        return;
      }
      if (paused) return;
      const map = {
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
      };
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      enqueueDirection(d[0], d[1]);
    }

    function stopLoop() {
      running = false;
      if (rafId !== null) { global.cancelAnimationFrame(rafId); rafId = null; }
    }

    function start() {
      stopLoop();
      snake = [{ x: 4, y: 8 }, { x: 3, y: 8 }, { x: 2, y: 8 }];
      dir = { x: 1, y: 0 };
      dirQueue = [];
      goldOrb = null;
      particles = [];
      eaten = 0;
      awaitingStart = true;
      running = true;
      paused = false;
      lastTick = 0;
      container.innerHTML = "";

      ctx.initStats([
        { key: "orbs", label: "Orbs", value: `0/${cfg.goal}` },
        { key: "goal", label: "Goal", value: String(cfg.goal) },
      ]);

      const canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      const stage = document.createElement("div");
      stage.className = "arcade-stage";

      canvas.addEventListener("pointerdown", (e) => { startX = e.clientX; startY = e.clientY; });
      canvas.addEventListener("pointerup", (e) => {
        if (paused) return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) enqueueDirection(dx > 0 ? 1 : -1, 0);
        else enqueueDirection(0, dy > 0 ? 1 : -1);
      });
      canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) {
        container.innerHTML = `<div class="view-sub">Canvas unavailable in this browser context.</div>`;
        return;
      }

      function fitCanvas() {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 340, height: 460, isLandscape: false };
        const dpadShown = Boolean(global.document && global.document.body && global.document.body.classList.contains("show-dpad"));
        const dpr = Math.min(2, Number(global.devicePixelRatio) || 1);
        let availSide;
        if (!dpadShown) {
          availSide = Math.min(vp.width, vp.height - 6);
        } else {
          availSide = vp.isLandscape
            ? Math.min(vp.width - 176, vp.height - 6)
            : Math.min(vp.width, vp.height - 118);
        }
        const side = Math.max(200, Math.min(460, Math.floor(availSide)));
        canvas.style.width = `${side}px`;
        canvas.style.height = `${side}px`;
        canvas.width = Math.round(side * dpr);
        canvas.height = Math.round(side * dpr);
        if (typeof canvasCtx.setTransform === "function") {
          const sc = (side * dpr) / CANVAS_SIZE;
          canvasCtx.setTransform(sc, 0, 0, sc, 0, 0);
        }
        draw();
      }

      stage.appendChild(canvas);

      const dpad = document.createElement("div");
      dpad.className = "dpad";
      [
        { label: "", vec: null }, { label: "↑", vec: [0, -1] }, { label: "", vec: null },
        { label: "←", vec: [-1, 0] }, { label: "↓", vec: [0, 1] }, { label: "→", vec: [1, 0] },
      ].forEach((b) => {
        if (!b.vec) dpad.appendChild(document.createElement("span"));
        else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = b.label;
          btn.setAttribute("aria-label", `Move ${b.label}`);
          btn.addEventListener("click", () => enqueueDirection(b.vec[0], b.vec[1]));
          dpad.appendChild(btn);
        }
      });
      stage.appendChild(dpad);
      container.appendChild(stage);

      spawnFood();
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
      pause: () => { paused = true; draw(); },
      resume: () => { paused = false; lastTick = 0; draw(); },
      unmount: () => {
        stopLoop();
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "snake-arcade",
    title: "Snake Classic",
    category: "Arcade",
    group: "arcade",
    cover: "assets/covers/snake-arcade.svg",
    summary: "50 HiDPI levels with buffered turns, rounded body, orbs & barrier arenas.",
    levels: LEVELS,
    mount,
  });
})(window);
