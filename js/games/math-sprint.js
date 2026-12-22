(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const goal = Math.min(35, 15 + Math.floor(idx * 0.41));
    const fuseMs = Math.max(2800, 5600 - idx * 56);
    const tier = level <= 12 ? 1 : level <= 24 ? 2 : level <= 37 ? 3 : 4;
    return {
      level,
      goal,
      fuseMs,
      tier,
      objective: tier === 4
        ? `Solve ${goal} speed algebra & multi-step equations before the fuse expires.`
        : `Solve ${goal} mental math equations before the timer runs out.`,
    };
  });

  function makeQuestion(tier, lastText) {
    let a, b, c, op, ans, text;
    for (let attempt = 0; attempt < 5; attempt++) {
      if (tier === 1) {
        op = Math.random() < 0.55 ? "+" : "-";
        a = 2 + Math.floor(Math.random() * 18);
        b = 1 + Math.floor(Math.random() * 14);
        if (op === "-" && b > a) [a, b] = [b, a];
        ans = op === "+" ? a + b : a - b;
        text = `${a} ${op} ${b} = ?`;
      } else if (tier === 2) {
        if (Math.random() < 0.48) {
          op = "×";
          a = 2 + Math.floor(Math.random() * 11);
          b = 2 + Math.floor(Math.random() * 9);
          ans = a * b;
        } else {
          op = Math.random() < 0.5 ? "+" : "-";
          a = 15 + Math.floor(Math.random() * 55);
          b = 8 + Math.floor(Math.random() * 35);
          if (op === "-" && b > a) [a, b] = [b, a];
          ans = op === "+" ? a + b : a - b;
        }
        text = `${a} ${op} ${b} = ?`;
      } else if (tier === 3) {
        const r = Math.random();
        if (r < 0.4) {
          a = 4 + Math.floor(Math.random() * 14);
          b = 3 + Math.floor(Math.random() * 11);
          ans = a * b;
          text = `${a} × ${b} = ?`;
        } else if (r < 0.75) {
          b = 2 + Math.floor(Math.random() * 11);
          ans = 2 + Math.floor(Math.random() * 14);
          a = b * ans;
          text = `${a} ÷ ${b} = ?`;
        } else {
          op = Math.random() < 0.5 ? "+" : "-";
          a = 30 + Math.floor(Math.random() * 90);
          b = 18 + Math.floor(Math.random() * 65);
          if (op === "-" && b > a) [a, b] = [b, a];
          ans = op === "+" ? a + b : a - b;
          text = `${a} ${op} ${b} = ?`;
        }
      } else {
        if (Math.random() < 0.5) {
          a = 3 + Math.floor(Math.random() * 9);
          b = 2 + Math.floor(Math.random() * 9);
          c = 2 + Math.floor(Math.random() * 14);
          ans = a * b + c;
          text = `${a} × ${b} + ${c} = ?`;
        } else {
          a = 8 + Math.floor(Math.random() * 25);
          ans = 4 + Math.floor(Math.random() * 22);
          c = a + ans;
          text = `${a} + ? = ${c}`;
        }
      }
      if (text !== lastText) break;
    }

    const choices = new Set([ans]);
    const offsets = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5];
    let guard = 0;
    while (choices.size < 4 && guard < 40) {
      guard += 1;
      const d = offsets[Math.floor(Math.random() * offsets.length)];
      const fake = ans + d;
      if (fake >= 0) choices.add(fake);
    }
    const shuffled = Array.from(choices).sort(() => Math.random() - 0.5);
    return { text, ans, choices: shuffled };
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let solved = 0;
    let currentQ = null;
    let lastQText = "";
    let running = true;
    let paused = false;
    let inputLocked = false;
    let lockTimer = null;
    let pausedRemainingMs = null;
    let fuseStart = 0;
    let fuseRaf = null;
    let eqEl = null;
    let fuseFill = null;
    let choiceBtns = [];

    function stopFuse() {
      running = false;
      if (fuseRaf !== null) { global.cancelAnimationFrame(fuseRaf); fuseRaf = null; }
      if (lockTimer !== null) { clearTimeout(lockTimer); lockTimer = null; }
    }

    function nextProblem() {
      if (!running) return;
      currentQ = makeQuestion(cfg.tier, lastQText);
      lastQText = currentQ.text;
      eqEl.textContent = currentQ.text;
      currentQ.choices.forEach((val, idx) => {
        choiceBtns[idx].textContent = String(val);
        choiceBtns[idx].dataset.val = String(val);
      });
      fuseStart = Date.now();
      if (fuseFill) fuseFill.style.width = "100%";
    }

    function pickAnswer(valStr) {
      if (!running || paused || inputLocked || !currentQ) return;
      inputLocked = true;
      lockTimer = setTimeout(() => { inputLocked = false; lockTimer = null; }, 95);

      const chosen = Number(valStr);
      if (chosen === currentQ.ans) {
        solved += 1;
        global.ArcadeSound.score();
        ctx.updateStat("solved", `${solved}/${cfg.goal}`);
        if (typeof ctx.updateProgress === "function") {
          ctx.updateProgress(solved / cfg.goal, `${solved} / ${cfg.goal} Solved`);
        }
        if (solved >= cfg.goal) {
          stopFuse();
          ctx.onWin({ stars: 3, summary: `Solved ${cfg.goal} equations cleanly` });
        } else {
          nextProblem();
        }
      } else {
        stopFuse();
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Wrong answer (${currentQ.text.replace("?", currentQ.ans)})` });
      }
    }

    function tickFuse() {
      if (!running || paused) return;
      const elapsed = Date.now() - fuseStart;
      const pct = Math.max(0, 100 - (elapsed / cfg.fuseMs) * 100);
      if (fuseFill) fuseFill.style.width = `${pct}%`;
      if (elapsed >= cfg.fuseMs) {
        stopFuse();
        global.ArcadeSound.oops();
        ctx.onFail({ summary: `Timed out at ${solved}/${cfg.goal} solved` });
        return;
      }
      fuseRaf = global.requestAnimationFrame(tickFuse);
    }

    function start() {
      stopFuse();
      solved = 0;
      running = true;
      paused = false;
      inputLocked = false;
      pausedRemainingMs = null;
      choiceBtns = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "solved", label: "Solved", value: `0/${cfg.goal}` },
        { key: "fuse", label: "Timer", value: `${(cfg.fuseMs / 1000).toFixed(1)}s` },
      ]);

      const wrap = document.createElement("div");
      wrap.className = "rt-wrap";

      const card = document.createElement("div");
      card.className = "rt-card";
      eqEl = document.createElement("div");
      eqEl.className = "ms-eq";
      card.appendChild(eqEl);

      const fuseTrack = document.createElement("div");
      fuseTrack.className = "mini-track";
      fuseTrack.style.width = "100%";
      fuseFill = document.createElement("div");
      fuseFill.className = "mini-fill";
      fuseTrack.appendChild(fuseFill);
      card.appendChild(fuseTrack);
      wrap.appendChild(card);

      const grid = document.createElement("div");
      grid.className = "rt-buttons";
      for (let i = 0; i < 4; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ms-choice";
        b.addEventListener("pointerdown", () => pickAnswer(b.dataset.val));
        choiceBtns.push(b);
        grid.appendChild(b);
      }
      wrap.appendChild(grid);
      container.appendChild(wrap);

      nextProblem();
      if (typeof global.requestAnimationFrame === "function") {
        fuseRaf = global.requestAnimationFrame(tickFuse);
      }
    }

    function pause() {
      if (!running || paused) return;
      paused = true;
      pausedRemainingMs = Math.max(0, cfg.fuseMs - (Date.now() - fuseStart));
      if (fuseRaf !== null) { global.cancelAnimationFrame(fuseRaf); fuseRaf = null; }
    }

    function resume() {
      if (!running || !paused) return;
      paused = false;
      fuseStart = Date.now() - (cfg.fuseMs - (pausedRemainingMs || cfg.fuseMs));
      if (typeof global.requestAnimationFrame === "function") {
        fuseRaf = global.requestAnimationFrame(tickFuse);
      }
    }

    function onKeyDown(e) {
      if (!running || paused) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && choiceBtns[n - 1]) {
        e.preventDefault();
        pickAnswer(choiceBtns[n - 1].dataset.val);
      }
    }

    global.addEventListener("keydown", onKeyDown);
    start();
    return {
      restart: start,
      pause,
      resume,
      unmount: () => {
        stopFuse();
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "math-sprint",
    title: "Math Sprint",
    category: "Quick Math",
    group: "puzzle",
    cover: "assets/covers/math-sprint.svg",
    summary: "50 fast mental-math stages scaling from addition to rapid division sprints.",
    levels: LEVELS,
    mount,
  });
})(window);
