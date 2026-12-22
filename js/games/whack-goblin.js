(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const holes = level > 20 ? 12 : 9;
    const cols = level > 20 ? 4 : 3;
    const goal = Math.min(75, 25 + Math.floor(idx * 1.02));
    const timeSec = Math.min(65, 45 + Math.floor(idx * 0.42));
    const spawnMs = Math.max(380, 820 - idx * 9);
    const stayMs = Math.max(600, 1180 - idx * 11);
    const bombRate = Math.min(0.32, 0.12 + idx * 0.004);
    const simultaneous = level >= 18 ? 2 : 1;
    return {
      level,
      holes,
      cols,
      goal,
      timeSec,
      spawnMs,
      stayMs,
      bombRate,
      simultaneous,
      objective: `Bonk goblins to score ${goal} pts in ${timeSec}s (dodge bombs!).`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let holeStates = [];
    let holeEls = [];
    let score = 0;
    let combo = 0;
    let timeLeft = cfg.timeSec;
    let running = true;
    let paused = false;
    let spawnTimer = null;
    let ttlTimer = null;
    let clockTimer = null;
    const popTimers = new Set();

    function clearTimers() {
      if (spawnTimer) { clearInterval(spawnTimer); spawnTimer = null; }
      if (ttlTimer) { clearInterval(ttlTimer); ttlTimer = null; }
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      popTimers.forEach((id) => clearTimeout(id));
      popTimers.clear();
    }

    function stopAll() {
      running = false;
      clearTimers();
    }

    function paintHole(idx, popLabel) {
      const st = holeStates[idx];
      const el = holeEls[idx];
      const critter = el.querySelector(".wg-critter");
      const tag = el.querySelector(".wg-pop");
      el.classList.toggle("up", st.type !== null);
      el.classList.toggle("bomb", st.type === "bomb");
      el.classList.toggle("king", st.type === "king");

      if (st.type === "goblin") critter.textContent = "😈";
      else if (st.type === "king") critter.textContent = "👑";
      else if (st.type === "bomb") critter.textContent = "💣";
      else critter.textContent = "";

      if (popLabel) {
        tag.textContent = popLabel;
        tag.classList.add("show");
        const tid = setTimeout(() => {
          popTimers.delete(tid);
          tag.classList.remove("show");
        }, 420);
        popTimers.add(tid);
      }
    }

    function spawnCritter() {
      if (!running || paused) return;
      const free = [];
      for (let i = 0; i < cfg.holes; i++) {
        if (holeStates[i].type === null) free.push(i);
      }
      if (!free.length) return;
      const waveCount = Math.min(free.length, cfg.simultaneous === 2 ? 2 : (cfg.level >= 18 && Math.random() < 0.35 ? 2 : 1));
      for (let w = 0; w < waveCount; w++) {
        const pickAt = Math.floor(Math.random() * free.length);
        const idx = free.splice(pickAt, 1)[0];
        const roll = Math.random();
        const kind = roll < cfg.bombRate ? "bomb" : roll > 0.86 ? "king" : "goblin";
        holeStates[idx].type = kind;
        holeStates[idx].ttlMs = kind === "king" ? Math.round(cfg.stayMs * 0.88) : cfg.stayMs;
        paintHole(idx, null);
      }
    }

    function hitHole(idx) {
      if (!running || paused) return;
      const kind = holeStates[idx].type;
      if (!kind) return;
      holeStates[idx].type = null;
      holeStates[idx].ttlMs = 0;

      if (kind === "goblin") {
        combo += 1;
        const pts = combo >= 3 ? 2 : 1;
        score += pts;
        global.ArcadeSound.bonk();
        paintHole(idx, combo >= 3 ? "+2 COMBO!" : "+1 BONK!");
        if (combo >= 3) combo = 0;
      } else if (kind === "king") {
        combo += 1;
        score += 3;
        global.ArcadeSound.match();
        paintHole(idx, "+3 KING!");
      } else {
        combo = 0;
        score = Math.max(0, score - 2);
        global.ArcadeSound.oops();
        paintHole(idx, "-2 OOF!");
      }
      ctx.updateStat("score", `${score}/${cfg.goal}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(score / cfg.goal, `${score} / ${cfg.goal} Pts · ${Math.max(0, timeLeft)}s left`);
      }

      if (score >= cfg.goal) {
        stopAll();
        const stars = timeLeft >= Math.ceil(cfg.timeSec * 0.35) ? 3 : timeLeft >= 5 ? 2 : 1;
        ctx.onWin({ stars, summary: `Bonked ${score} pts with ${timeLeft}s left` });
      }
    }

    function beginLoops() {
      clearTimers();
      spawnTimer = setInterval(() => { if (!paused) spawnCritter(); }, cfg.spawnMs);
      ttlTimer = setInterval(() => {
        if (!running || paused) return;
        for (let i = 0; i < cfg.holes; i++) {
          if (holeStates[i].type !== null) {
            holeStates[i].ttlMs -= 60;
            if (holeStates[i].ttlMs <= 0) {
              holeStates[i].type = null;
              holeStates[i].ttlMs = 0;
              paintHole(i, null);
            }
          }
        }
      }, 60);
      clockTimer = setInterval(() => {
        if (!running || paused) return;
        timeLeft -= 1;
        ctx.updateStat("time", `${Math.max(0, timeLeft)}s`);
        if (typeof ctx.updateProgress === "function") {
          ctx.updateProgress(score / cfg.goal, `${score} / ${cfg.goal} Pts · ${Math.max(0, timeLeft)}s left`);
        }
        if (timeLeft <= 0) {
          stopAll();
          ctx.onFail({ summary: `Time's up! Scored ${score}/${cfg.goal}` });
        }
      }, 1000);
    }

    function start() {
      stopAll();
      score = 0;
      combo = 0;
      timeLeft = cfg.timeSec;
      running = true;
      paused = false;
      holeStates = Array.from({ length: cfg.holes }, () => ({ type: null, ttlMs: 0 }));
      holeEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Score", value: `0/${cfg.goal}` },
        { key: "time", label: "Time", value: `${timeLeft}s` },
      ]);

      const grid = document.createElement("div");
      grid.className = "wg-grid";
      grid.style.setProperty("--cols", String(cfg.cols));

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function"
          ? ctx.getViewportSize()
          : { width: 340, height: 420 };
        const rows = Math.ceil(cfg.holes / cfg.cols);
        const gap = 10;
        const maxByW = (vp.width - gap * (cfg.cols - 1)) / cfg.cols;
        const maxByH = (vp.height - gap * (rows - 1)) / rows;
        const cell = Math.max(54, Math.min(108, Math.floor(Math.min(maxByW, maxByH))));
        grid.style.width = `${Math.min(vp.width, cell * cfg.cols + gap * (cfg.cols - 1))}px`;
      };

      const frag = document.createDocumentFragment();
      for (let i = 0; i < cfg.holes; i++) {
        const hole = document.createElement("button");
        hole.type = "button";
        hole.className = "wg-hole";
        hole.innerHTML = `<span class="wg-pop"></span><span class="wg-critter"></span>`;
        hole.addEventListener("pointerdown", () => hitHole(i));
        holeEls.push(hole);
        frag.appendChild(hole);
      }
      grid.appendChild(frag);
      container.appendChild(grid);
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);

      spawnCritter();
      beginLoops();
    }

    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: stopAll,
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "whack-goblin",
    title: "Whack-a-Goblin",
    category: "Comedy Reflex",
    group: "arcade",
    cover: "assets/covers/whack-goblin.svg",
    summary: "50 levels of chaotic burrow bonking — smash kings, dodge explosive bombs!",
    levels: LEVELS,
    mount,
  });
})(window);
