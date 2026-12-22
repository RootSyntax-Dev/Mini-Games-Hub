(function (global) {
  "use strict";

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const boxes = level > 25 ? 4 : 3;
    const smartness = Math.min(0.96, 0.4 + idx * 0.012);
    return {
      level,
      boxes,
      smartness,
      objective: `Draw lines to claim more of the ${boxes * boxes} territory boxes than the AI.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const N = cfg.boxes;
    let hEdges = [];
    let vEdges = [];
    let owners = [];
    let myPts = 0;
    let aiPts = 0;
    let turnLocked = false;
    let finished = false;
    let paused = false;
    let svgEl = null;
    let statusEl = null;
    const timers = new Set();

    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    }

    function boxSides(r, c) {
      return (hEdges[r][c] ? 1 : 0) + (hEdges[r + 1][c] ? 1 : 0) + (vEdges[r][c] ? 1 : 0) + (vEdges[r][c + 1] ? 1 : 0);
    }

    function checkCompletedBoxes(player) {
      let claimed = 0;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (owners[r][c] === 0 && boxSides(r, c) === 4) {
            owners[r][c] = player;
            claimed += 1;
            if (player === 1) myPts += 1;
            else aiPts += 1;
          }
        }
      }
      return claimed;
    }

    function paint() {
      const step = 80 / N;
      const ox = 10, oy = 10;
      const parts = [];

      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (owners[r][c] > 0) {
            parts.push(`<rect x="${ox + c * step + 2}" y="${oy + r * step + 2}" width="${step - 4}" height="${step - 4}" rx="2" fill="${owners[r][c] === 1 ? "rgba(225,29,72,0.34)" : "rgba(56,189,248,0.34)"}"/>`);
          }
        }
      }
      for (let r = 0; r <= N; r++) {
        for (let c = 0; c < N; c++) {
          const x1 = ox + c * step, y = oy + r * step;
          const p = hEdges[r][c];
          const col = p === 1 ? "#fb7185" : p === 2 ? "#38bdf8" : "#242c3e";
          parts.push(`<line x1="${x1 + 2}" y1="${y}" x2="${x1 + step - 2}" y2="${y}" stroke="${col}" stroke-width="${p ? 3.5 : 2.5}" stroke-linecap="round"/>`);
          parts.push(`<rect x="${x1 + 1}" y="${y - 4}" width="${step - 2}" height="8" fill="transparent" data-edge="h,${r},${c}" style="cursor:pointer"/>`);
        }
      }
      for (let r = 0; r < N; r++) {
        for (let c = 0; c <= N; c++) {
          const x = ox + c * step, y1 = oy + r * step;
          const p = vEdges[r][c];
          const col = p === 1 ? "#fb7185" : p === 2 ? "#38bdf8" : "#242c3e";
          parts.push(`<line x1="${x}" y1="${y1 + 2}" x2="${x}" y2="${y1 + step - 2}" stroke="${col}" stroke-width="${p ? 3.5 : 2.5}" stroke-linecap="round"/>`);
          parts.push(`<rect x="${x - 4}" y="${y1 + 1}" width="8" height="${step - 2}" fill="transparent" data-edge="v,${r},${c}" style="cursor:pointer"/>`);
        }
      }
      for (let r = 0; r <= N; r++) {
        for (let c = 0; c <= N; c++) {
          parts.push(`<circle cx="${ox + c * step}" cy="${oy + r * step}" r="2.2" fill="#f8fafc"/>`);
        }
      }

      svgEl.innerHTML = parts.join("");
      svgEl.querySelectorAll("[data-edge]").forEach((el) => {
        el.addEventListener("click", () => {
          const [kind, rr, cc] = el.getAttribute("data-edge").split(",");
          handleEdge(kind, Number(rr), Number(cc));
        });
      });

      ctx.updateStat("score", `${myPts} — ${aiPts}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress((myPts + aiPts) / (N * N), `You ${myPts} — ${aiPts} AI`);
      }

      if (!finished && myPts + aiPts === N * N) {
        finished = true;
        if (myPts > aiPts) {
          global.ArcadeSound.match();
          ctx.onWin({ stars: myPts - aiPts >= 4 ? 3 : 2, summary: `Won territory ${myPts} — ${aiPts}` });
        } else {
          global.ArcadeSound.oops();
          ctx.onFail({ summary: `AI won territory ${aiPts} — ${myPts}` });
        }
      }
    }

    function allOpenEdges() {
      const list = [];
      for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) if (!hEdges[r][c]) list.push({ kind: "h", r, c });
      for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) if (!vEdges[r][c]) list.push({ kind: "v", r, c });
      return list;
    }

    function runAiTurn() {
      if (finished || paused) { turnLocked = false; return; }
      const open = allOpenEdges();
      if (!open.length) { turnLocked = false; return; }

      let pick = open[Math.floor(Math.random() * open.length)];
      if (Math.random() <= cfg.smartness) {
        // Check edge that completes a 3-sided box
        const capture = open.find((e) => {
          if (e.kind === "h") return (e.r > 0 && boxSides(e.r - 1, e.c) === 3) || (e.r < N && boxSides(e.r, e.c) === 3);
          return (e.c > 0 && boxSides(e.r, e.c - 1) === 3) || (e.c < N && boxSides(e.r, e.c) === 3);
        });
        if (capture) pick = capture;
        else {
          const safe = open.filter((e) => {
            if (e.kind === "h") return !(e.r > 0 && boxSides(e.r - 1, e.c) === 2) && !(e.r < N && boxSides(e.r, e.c) === 2);
            return !(e.c > 0 && boxSides(e.r, e.c - 1) === 2) && !(e.c < N && boxSides(e.r, e.c) === 2);
          });
          if (safe.length) pick = safe[Math.floor(Math.random() * safe.length)];
        }
      }

      if (pick.kind === "h") hEdges[pick.r][pick.c] = 2;
      else vEdges[pick.r][pick.c] = 2;
      const got = checkCompletedBoxes(2);
      global.ArcadeSound[got > 0 ? "bonk" : "slide"]();
      paint();
      if (finished) return;
      if (got > 0) {
        later(runAiTurn, 260);
      } else {
        turnLocked = false;
        if (statusEl) { statusEl.textContent = "YOUR TURN (CRIMSON)"; statusEl.className = "phase-pill phase-go"; }
      }
    }

    function handleEdge(kind, r, c) {
      if (finished || paused || turnLocked) return;
      if (kind === "h" && hEdges[r][c]) return;
      if (kind === "v" && vEdges[r][c]) return;
      if (kind === "h") hEdges[r][c] = 1;
      else vEdges[r][c] = 1;
      const got = checkCompletedBoxes(1);
      global.ArcadeSound[got > 0 ? "score" : "click"]();
      paint();
      if (finished) return;
      if (got > 0) {
        if (statusEl) { statusEl.textContent = "BONUS TURN! GO AGAIN"; statusEl.className = "phase-pill phase-go"; }
      } else {
        turnLocked = true;
        if (statusEl) { statusEl.textContent = "AI THINKING..."; statusEl.className = "phase-pill phase-watch"; }
        later(runAiTurn, 260);
      }
    }

    function start() {
      clearTimers();
      hEdges = Array.from({ length: N + 1 }, () => Array(N).fill(0));
      vEdges = Array.from({ length: N }, () => Array(N + 1).fill(0));
      owners = Array.from({ length: N }, () => Array(N).fill(0));
      myPts = 0;
      aiPts = 0;
      turnLocked = false;
      finished = false;
      paused = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "score", label: "Boxes", value: "0 — 0" },
      ]);

      statusEl = document.createElement("div");
      statusEl.className = "phase-pill phase-go";
      statusEl.textContent = "YOUR TURN (CRIMSON)";
      container.appendChild(statusEl);

      const wrap = document.createElement("div");
      wrap.className = "sp-board";
      wrap.style.display = "flex";
      wrap.style.alignItems = "center";
      wrap.style.justifyContent = "center";

      svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svgEl.setAttribute("viewBox", "0 0 100 100");
      svgEl.style.width = "100%";
      svgEl.style.height = "100%";
      wrap.appendChild(svgEl);
      container.appendChild(wrap);

      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        wrap.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 54, 340)))}px`;
      };
      fitBoard();
      if (typeof ctx.onResize === "function") ctx.onResize(fitBoard);
      paint();
    }

    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: clearTimers,
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "dots-boxes",
    title: "Dots & Boxes",
    category: "Territory Strategy",
    group: "board",
    cover: "assets/covers/dots-boxes.svg",
    summary: "Draw connecting edges to close boxes, chain captures & beat the AI.",
    levels: LEVELS,
    mount,
  });
})(window);
