(function (global) {
  "use strict";

  function rngFor(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeHashiLevel(cfg) {
    const rand = rngFor(cfg.level * 4813 + cfg.size * 17);
    const n = cfg.size;
    // Build orthogonal islands graph without crossing bridges
    const islands = [];
    for (let r = 0; r < n; r += 2) {
      for (let c = 0; c < n; c += 2) {
        if (islands.length < cfg.islandCount && (r === 0 || rand() < 0.8)) {
          islands.push({ id: islands.length, r, c, req: 0 });
        }
      }
    }
    const edges = [];
    for (let i = 0; i < islands.length; i++) {
      for (let j = i + 1; j < islands.length; j++) {
        const a = islands[i], b = islands[j];
        if (a.r === b.r && Math.abs(a.c - b.c) === 2) {
          edges.push({ a: i, b: j, sol: 1 + (rand() < 0.4 ? 1 : 0), count: 0 });
        } else if (a.c === b.c && Math.abs(a.r - b.r) === 2 && edges.filter((e) => e.a === i || e.b === i).length < 2) {
          edges.push({ a: i, b: j, sol: 1, count: 0 });
        }
      }
    }
    edges.forEach((e) => {
      islands[e.a].req += e.sol;
      islands[e.b].req += e.sol;
    });
    return { n, islands: islands.filter((x) => x.req > 0), edges };
  }

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const size = level > 25 ? 7 : 5;
    const islandCount = level > 25 ? 9 : 6;
    return {
      level,
      size,
      islandCount,
      objective: "Tap between two islands to cycle 0/1/2 bridges until every island's target matches.",
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let puzzle = null;
    let selected = -1;
    let finished = false;
    let paused = false;
    let svgEl = null;

    function degree(id) {
      return puzzle.edges.reduce((sum, e) => (e.a === id || e.b === id ? sum + e.count : sum), 0);
    }

    function paint() {
      const { n, islands, edges } = puzzle;
      const step = 100 / n;
      const parts = [];

      edges.forEach((e) => {
        if (e.count === 0) return;
        const ia = islands.find((x) => x.id === e.a);
        const ib = islands.find((x) => x.id === e.b);
        if (!ia || !ib) return;
        const x1 = (ia.c + 0.5) * step, y1 = (ia.r + 0.5) * step;
        const x2 = (ib.c + 0.5) * step, y2 = (ib.r + 0.5) * step;
        if (e.count === 1) {
          parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#38bdf8" stroke-width="2.5"/>`);
        } else {
          const dx = ia.r === ib.r ? 0 : 1.8;
          const dy = ia.c === ib.c ? 0 : 1.8;
          parts.push(`<line x1="${x1 - dx}" y1="${y1 - dy}" x2="${x2 - dx}" y2="${y2 - dy}" stroke="#22c55e" stroke-width="2"/>`);
          parts.push(`<line x1="${x1 + dx}" y1="${y1 + dy}" x2="${x2 + dx}" y2="${y2 + dy}" stroke="#22c55e" stroke-width="2"/>`);
        }
      });

      let satisfied = 0;
      islands.forEach((isl) => {
        const cur = degree(isl.id);
        const ok = cur === isl.req;
        if (ok) satisfied += 1;
        const cx = (isl.c + 0.5) * step, cy = (isl.r + 0.5) * step;
        const fill = ok ? "#14532d" : cur > isl.req ? "#7f1d1d" : "#151922";
        const stroke = selected === isl.id ? "#e11d48" : ok ? "#22c55e" : "#475569";
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${step * 0.42}" fill="${fill}" stroke="${stroke}" stroke-width="2" data-isl="${isl.id}" style="cursor:pointer"/>`);
        parts.push(`<text x="${cx}" y="${cy + 3.2}" fill="#f8fafc" font-size="8.5" font-weight="800" text-anchor="middle" style="pointer-events:none">${isl.req}</text>`);
      });

      svgEl.innerHTML = parts.join("");
      svgEl.querySelectorAll("[data-isl]").forEach((el) => {
        el.addEventListener("click", () => handleTap(Number(el.getAttribute("data-isl"))));
      });

      ctx.updateStat("islands", `${satisfied}/${islands.length}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(satisfied / islands.length, `${satisfied} / ${islands.length} Islands`);
      }
      if (!finished && satisfied === islands.length) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: 3, summary: `Connected all ${islands.length} islands cleanly!` });
      }
    }

    function handleTap(id) {
      if (finished || paused) return;
      if (selected === -1) {
        selected = id;
        global.ArcadeSound.ui();
        paint();
        return;
      }
      if (selected === id) {
        selected = -1;
        paint();
        return;
      }
      const edge = puzzle.edges.find((e) => (e.a === selected && e.b === id) || (e.a === id && e.b === selected));
      selected = -1;
      if (!edge) {
        global.ArcadeSound.oops();
        paint();
        return;
      }
      edge.count = (edge.count + 1) % 3;
      global.ArcadeSound.click();
      paint();
    }

    function start() {
      puzzle = makeHashiLevel(cfg);
      selected = -1;
      finished = false;
      paused = false;
      container.innerHTML = "";

      ctx.initStats([
        { key: "islands", label: "Balanced", value: `0/${puzzle.islands.length}` },
      ]);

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
        wrap.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 46, 350)))}px`;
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
      unmount: () => {},
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "island-bridges",
    title: "Island Bridges (Hashi)",
    category: "Link Logic",
    group: "puzzle",
    cover: "assets/covers/island-bridges.svg",
    summary: "Build non-crossing single and double bridges matching island counts.",
    levels: LEVELS,
    mount,
  });
})(window);
