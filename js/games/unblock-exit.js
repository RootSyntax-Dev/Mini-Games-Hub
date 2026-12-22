(function (global) {
  "use strict";

  // Verified Rush-Hour style car configurations (hero id='R' on row 2, horizontal)
  const PRESETS = [
    [
      { id: "R", r: 2, c: 1, len: 2, dir: "h" },
      { id: "A", r: 1, c: 3, len: 3, dir: "v" },
      { id: "B", r: 4, c: 2, len: 2, dir: "h" },
      { id: "C", r: 2, c: 4, len: 2, dir: "v" },
    ],
    [
      { id: "R", r: 2, c: 0, len: 2, dir: "h" },
      { id: "A", r: 0, c: 2, len: 3, dir: "v" },
      { id: "B", r: 3, c: 1, len: 2, dir: "h" },
      { id: "C", r: 1, c: 4, len: 2, dir: "v" },
      { id: "D", r: 4, c: 3, len: 2, dir: "h" },
    ],
    [
      { id: "R", r: 2, c: 1, len: 2, dir: "h" },
      { id: "A", r: 0, c: 0, len: 2, dir: "v" },
      { id: "B", r: 0, c: 3, len: 3, dir: "v" },
      { id: "C", r: 3, c: 2, len: 2, dir: "h" },
      { id: "D", r: 1, c: 5, len: 3, dir: "v" },
      { id: "E", r: 4, c: 0, len: 2, dir: "h" },
    ],
    [
      { id: "R", r: 2, c: 0, len: 2, dir: "h" },
      { id: "A", r: 0, c: 2, len: 3, dir: "v" },
      { id: "B", r: 1, c: 3, len: 2, dir: "v" },
      { id: "C", r: 3, c: 2, len: 3, dir: "h" },
      { id: "D", r: 0, c: 4, len: 2, dir: "v" },
      { id: "E", r: 4, c: 0, len: 2, dir: "v" },
      { id: "F", r: 5, c: 3, len: 2, dir: "h" },
    ],
  ];

  const COLORS = {
    R: "#e11d48", A: "#38bdf8", B: "#22c55e", C: "#eab308", D: "#a855f7", E: "#f97316", F: "#ec4899",
  };

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const preset = PRESETS[idx % PRESETS.length];
    return {
      level,
      cars: preset.map((x) => ({ ...x })),
      objective: "Slide vehicles inside the 6x6 lot to free the red car to the right exit.",
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let cars = [];
    let selectedId = "R";
    let moves = 0;
    let finished = false;
    let paused = false;
    let cellEls = [];

    function occMap(skipId) {
      const m = new Map();
      cars.forEach((car) => {
        if (car.id === skipId) return;
        for (let k = 0; k < car.len; k++) {
          const r = car.dir === "v" ? car.r + k : car.r;
          const c = car.dir === "h" ? car.c + k : car.c;
          m.set(`${r},${c}`, car.id);
        }
      });
      return m;
    }

    function moveCar(id, delta) {
      if (finished || paused) return false;
      const car = cars.find((x) => x.id === id);
      if (!car) return false;
      const occ = occMap(id);
      const nr = car.dir === "v" ? car.r + delta : car.r;
      const nc = car.dir === "h" ? car.c + delta : car.c;
      if (nr < 0 || nc < 0) return false;
      if (car.dir === "v" && nr + car.len > 6) return false;
      if (car.dir === "h" && nc + car.len > 6) return false;
      for (let k = 0; k < car.len; k++) {
        const cr = car.dir === "v" ? nr + k : nr;
        const cc = car.dir === "h" ? nc + k : nc;
        if (occ.has(`${cr},${cc}`)) return false;
      }
      car.r = nr;
      car.c = nc;
      moves += 1;
      global.ArcadeSound.slide();
      paint();
      return true;
    }

    function paint() {
      const occ = new Map();
      cars.forEach((car) => {
        for (let k = 0; k < car.len; k++) {
          const r = car.dir === "v" ? car.r + k : car.r;
          const c = car.dir === "h" ? car.c + k : car.c;
          occ.set(`${r},${c}`, car);
        }
      });

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const el = cellEls[r * 6 + c];
          const car = occ.get(`${r},${c}`);
          if (car) {
            el.style.background = COLORS[car.id] || "#64748b";
            el.className = `ub-cell car${car.id === selectedId ? " sel" : ""}`;
            el.textContent = car.id === "R" ? "▶" : car.id;
          } else {
            el.style.background = "";
            el.className = `ub-cell${r === 2 && c === 5 ? " exit-gate" : ""}`;
            el.textContent = r === 2 && c === 5 ? "EXIT" : "";
          }
        }
      }
      const hero = cars.find((x) => x.id === "R");
      const progress = hero ? hero.c / 4 : 0;
      ctx.updateStat("moves", String(moves));
      if (typeof ctx.updateProgress === "function") ctx.updateProgress(progress, `${Math.round(progress * 100)}% to Exit`);

      if (!finished && hero && hero.c + hero.len === 6) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: moves <= 12 ? 3 : 2, summary: `Escaped lot in ${moves} moves` });
      }
    }

    function start() {
      cars = cfg.cars.map((x) => ({ ...x }));
      selectedId = "R";
      moves = 0;
      finished = false;
      paused = false;
      cellEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "moves", label: "Moves", value: "0" },
      ]);

      const bar = document.createElement("div");
      bar.className = "ingame-bar";
      [
        { label: "◀ -1", act: () => moveCar(selectedId, -1) },
        { label: "+1 ▶", act: () => moveCar(selectedId, 1) },
      ].forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-ghost btn-sm";
        btn.textContent = b.label;
        btn.addEventListener("click", b.act);
        bar.appendChild(btn);
      });
      container.appendChild(bar);

      const board = document.createElement("div");
      board.className = "sp-board";
      board.style.gridTemplateColumns = "repeat(6, 1fr)";
      board.style.gap = "4px";
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ub-cell";
          btn.addEventListener("click", () => {
            if (finished || paused) return;
            const occ = occMap(null);
            const hitId = occ.get(`${r},${c}`);
            if (hitId) {
              selectedId = hitId;
              global.ArcadeSound.ui();
              paint();
            } else {
              const car = cars.find((x) => x.id === selectedId);
              if (!car) return;
              if (car.dir === "h" && r === car.r) moveCar(car.id, c > car.c ? 1 : -1);
              else if (car.dir === "v" && c === car.c) moveCar(car.id, r > car.r ? 1 : -1);
            }
          });
          cellEls.push(btn);
          board.appendChild(btn);
        }
      }
      container.appendChild(board);
      const fitBoard = () => {
        const vp = typeof ctx.getViewportSize === "function" ? ctx.getViewportSize() : { width: 320, height: 420 };
        board.style.width = `${Math.floor(Math.max(210, Math.min(vp.width, vp.height - 64, 340)))}px`;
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
    id: "unblock-exit",
    title: "Unblock Car Exit",
    category: "Sliding Logic",
    group: "puzzle",
    cover: "assets/covers/unblock-exit.svg",
    summary: "Slide blocking vehicles in tight lanes to clear a path for the red car.",
    levels: LEVELS,
    mount,
  });
})(window);
