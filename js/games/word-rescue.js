(function (global) {
  "use strict";

  const WORDS = [
    ["GALAXY", "Space"], ["ROCKET", "Space"], ["CIPHER", "Security"], ["JUNGLE", "Nature"], ["BEACON", "Signal"],
    ["PLASMA", "Energy"], ["DRAGON", "Legend"], ["MATRIX", "Logic"], ["VECTOR", "Math"], ["CRYSTAL", "Earth"],
    ["CIRCUIT", "Tech"], ["HORIZON", "Sky"], ["QUANTUM", "Science"], ["SPECTRUM", "Light"], ["FORTRESS", "Build"],
    ["STARLIGHT", "Space"], ["VORTEX", "Physics"], ["PHANTOM", "Stealth"], ["DIAMOND", "Gem"], ["ANCHOR", "Ocean"],
    ["COBALT", "Metal"], ["NEBULA", "Space"], ["ENIGMA", "Puzzle"], ["ECLIPSE", "Orbit"], ["CHRONOS", "Time"],
  ];

  const KB = ["ABCDEFGHI", "JKLMNOPQR", "STUVWXYZ"];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    const [word, clue] = WORDS[idx % WORDS.length];
    const maxMiss = level >= 30 ? 5 : 6;
    return {
      level,
      word,
      clue,
      maxMiss,
      objective: `Guess the hidden ${word.length}-letter cipher word (Clue: ${clue}) before ${maxMiss} misses.`,
    };
  });

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let guessed = new Set();
    let misses = 0;
    let finished = false;
    let paused = false;
    let wordEl = null;
    let btnMap = {};

    function uniqueLetters(w) {
      return new Set(w.split("")).size;
    }

    function paint() {
      const chars = cfg.word.split("");
      const revealedCount = chars.filter((ch) => guessed.has(ch)).length;
      wordEl.innerHTML = chars.map((ch) => {
        const show = guessed.has(ch) || finished;
        return `<span class="wr-slot${guessed.has(ch) ? " hit" : ""}">${show ? ch : "_"}</span>`;
      }).join("");

      Object.keys(btnMap).forEach((k) => {
        const b = btnMap[k];
        if (!guessed.has(k)) { b.className = "qkey"; b.disabled = finished; return; }
        b.disabled = true;
        b.className = cfg.word.includes(k) ? "qkey exact" : "qkey absent";
      });

      ctx.updateStat("lives", `${cfg.maxMiss - misses}/${cfg.maxMiss}`);
      if (typeof ctx.updateProgress === "function") {
        ctx.updateProgress(revealedCount / chars.length, `${revealedCount} / ${chars.length} Letters`);
      }

      if (!finished && revealedCount === chars.length) {
        finished = true;
        global.ArcadeSound.match();
        ctx.onWin({ stars: misses <= 1 ? 3 : misses <= 3 ? 2 : 1, summary: `Rescued "${cfg.word}" with ${cfg.maxMiss - misses} shields` });
      } else if (!finished && misses >= cfg.maxMiss) {
        finished = true;
        global.ArcadeSound.oops();
        paint();
        ctx.onFail({ summary: `Shield broken! Word was "${cfg.word}"` });
      }
    }

    function pickLetter(ch) {
      if (finished || paused || guessed.has(ch)) return;
      guessed.add(ch);
      if (cfg.word.includes(ch)) {
        global.ArcadeSound.score();
      } else {
        misses += 1;
        global.ArcadeSound.oops();
      }
      paint();
    }

    function onKeyDown(e) {
      if (finished || paused || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) pickLetter(e.key.toUpperCase());
    }

    function start() {
      guessed = new Set([cfg.word[0]]);
      misses = 0;
      finished = false;
      paused = false;
      btnMap = {};
      container.innerHTML = "";

      ctx.initStats([
        { key: "lives", label: "Shields", value: `${cfg.maxMiss}/${cfg.maxMiss}` },
        { key: "clue", label: "Clue", value: cfg.clue },
      ]);

      const pill = document.createElement("div");
      pill.className = "phase-pill phase-go";
      pill.textContent = `CLUE: ${cfg.clue.toUpperCase()} · ${cfg.word.length} LETTERS`;
      container.appendChild(pill);

      wordEl = document.createElement("div");
      wordEl.className = "wr-word";
      container.appendChild(wordEl);

      const kb = document.createElement("div");
      kb.className = "qwerty-kb";
      KB.forEach((row) => {
        const rEl = document.createElement("div");
        rEl.className = "qwerty-row";
        row.split("").forEach((ch) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "qkey";
          b.textContent = ch;
          b.addEventListener("click", () => pickLetter(ch));
          btnMap[ch] = b;
          rEl.appendChild(b);
        });
        kb.appendChild(rEl);
      });
      container.appendChild(kb);
      paint();
    }

    global.addEventListener("keydown", onKeyDown);
    start();
    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: () => global.removeEventListener("keydown", onKeyDown),
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "word-rescue",
    title: "Word Rescue (Hangman)",
    category: "Word Cipher",
    group: "memory",
    cover: "assets/covers/word-rescue.svg",
    summary: "Crack secret themed words letter by letter before shield integrity breaks.",
    levels: LEVELS,
    mount,
  });
})(window);
