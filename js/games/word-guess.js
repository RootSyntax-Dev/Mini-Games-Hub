(function (global) {
  "use strict";

  const BANK = [
    ["LION", "Animal"], ["FROG", "Animal"], ["STAR", "Space"], ["MOON", "Space"], ["CAKE", "Food"],
    ["TACO", "Food"], ["GAME", "Arcade"], ["CODE", "Tech"], ["PINE", "Nature"], ["WAVE", "Nature"],
    ["TIGER", "Animal"], ["PANDA", "Animal"], ["APPLE", "Food"], ["PIZZA", "Food"], ["COMET", "Space"],
    ["ORBIT", "Space"], ["LASER", "Arcade"], ["SCORE", "Arcade"], ["CLOUD", "Tech"], ["PIXEL", "Tech"],
    ["OCEAN", "Nature"], ["STORM", "Nature"], ["QUEST", "Arcade"], ["BADGE", "Arcade"], ["DONUT", "Food"],
    ["MONKEY", "Animal"], ["FALCON", "Animal"], ["PLANET", "Space"], ["ROCKET", "Space"], ["BURGER", "Food"],
    ["COFFEE", "Food"], ["PUZZLE", "Arcade"], ["ARCADE", "Arcade"], ["BINARY", "Tech"], ["SERVER", "Tech"],
    ["FOREST", "Nature"], ["CANYON", "Nature"], ["DRAGON", "Legend"], ["WIZARD", "Legend"], ["CIPHER", "Logic"],
    ["DOLPHIN", "Animal"], ["PANTHER", "Animal"], ["GALAXY", "Space"], ["NEBULA", "Space"], ["NOODLES", "Food"],
    ["CRYSTAL", "Nature"], ["NETWORK", "Tech"], ["QUANTUM", "Science"], ["SPECTRUM", "Science"], ["CHAMPION", "Arcade"],
  ];

  const LEVELS = BANK.map(([word, hint], idx) => ({
    level: idx + 1,
    word,
    hint,
    maxMisses: 6,
    objective: `Crack the ${word.length}-letter vault word (Category: ${hint}).`,
  }));

  const KB_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    const target = cfg.word;
    let guessed = new Set();
    let misses = 0;
    let hintUsed = false;
    let finished = false;
    let paused = false;
    let slotEls = [];
    let lockSegs = [];
    let keyBtns = {};
    let slotsWrap = null;
    let hintBtn = null;
    let shakeTimer = null;

    function clearTimers() {
      if (shakeTimer !== null) {
        clearTimeout(shakeTimer);
        shakeTimer = null;
      }
    }

    function updateVaultGauge() {
      lockSegs.forEach((seg, idx) => {
        const cracked = idx < misses;
        seg.setAttribute("stroke", cracked ? "#ef4444" : "#22c55e");
        seg.setAttribute("opacity", cracked ? "0.9" : "0.95");
      });
    }

    function updateSlots(revealOnFail) {
      let revealed = 0;
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        const show = guessed.has(ch);
        if (show) revealed += 1;
        if (show) {
          slotEls[i].textContent = ch;
          slotEls[i].classList.add("revealed");
        } else if (revealOnFail) {
          slotEls[i].textContent = ch;
          slotEls[i].classList.add("failed-reveal");
        } else {
          slotEls[i].textContent = "";
        }
      }
      ctx.updateStat("lives", `${cfg.maxMisses - misses}/${cfg.maxMisses}`);
      ctx.updateStat("letters", `${revealed}/${target.length}`);
      updateVaultGauge();
    }

    function pickLetter(ch) {
      if (finished || paused || guessed.has(ch)) return;
      guessed.add(ch);
      const btn = keyBtns[ch];
      const hit = target.includes(ch);

      if (btn) {
        btn.disabled = true;
        btn.classList.add(hit ? "hit" : "miss");
      }

      if (hit) {
        global.ArcadeSound.match();
        updateSlots(false);
        const wonNow = target.split("").every((c) => guessed.has(c));
        if (wonNow) {
          finished = true;
          if (hintBtn) hintBtn.disabled = true;
          const stars = misses === 0 && !hintUsed ? 3 : misses <= 3 ? 2 : 1;
          ctx.onWin({ stars, summary: `Cracked "${target}" (${cfg.maxMisses - misses} shield left)` });
        }
      } else {
        misses += 1;
        global.ArcadeSound.oops();
        if (slotsWrap) {
          slotsWrap.classList.remove("shake");
          slotsWrap.classList.add("shake");
          clearTimers();
          shakeTimer = setTimeout(() => {
            slotsWrap.classList.remove("shake");
            shakeTimer = null;
          }, 300);
        }
        const failedNow = misses >= cfg.maxMisses;
        updateSlots(failedNow);
        if (failedNow) {
          finished = true;
          if (hintBtn) hintBtn.disabled = true;
          ctx.onFail({ summary: `Vault locked! Word was "${target}"` });
        }
      }
    }

    function useLetterHint() {
      if (finished || paused || hintUsed) return;
      const hidden = target.split("").filter((ch) => !guessed.has(ch));
      if (!hidden.length) return;
      hintUsed = true;
      if (hintBtn) {
        hintBtn.disabled = true;
        hintBtn.textContent = "Hint Used";
      }
      const uniqueHidden = Array.from(new Set(hidden));
      const pick = uniqueHidden[Math.floor(Math.random() * uniqueHidden.length)];
      pickLetter(pick);
    }

    function onKeyDown(e) {
      if (finished || paused || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        pickLetter(e.key.toUpperCase());
      }
    }

    function start() {
      clearTimers();
      guessed = new Set();
      misses = 0;
      hintUsed = false;
      finished = false;
      paused = false;
      slotEls = [];
      lockSegs = [];
      keyBtns = {};
      container.innerHTML = "";

      ctx.initStats([
        { key: "lives", label: "Shield", value: `${cfg.maxMisses}/${cfg.maxMisses}` },
        { key: "letters", label: "Letters", value: `0/${target.length}` },
      ]);

      // Top game bar: Vault 6-segment security ring + category clue + 1-use Hint
      const topStrip = document.createElement("div");
      topStrip.className = "ingame-bar";

      const gaugeWrap = document.createElement("div");
      gaugeWrap.className = "vault-gauge";
      gaugeWrap.innerHTML = `
        <svg viewBox="0 0 64 36" width="60" height="34" aria-hidden="true">
          <line x1="6" y1="28" x2="14" y2="28" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="16" y1="20" x2="24" y2="20" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="26" y1="12" x2="34" y2="12" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="36" y1="12" x2="44" y2="12" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="46" y1="20" x2="54" y2="20" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
          <line x1="56" y1="28" x2="60" y2="28" stroke="#22c55e" stroke-width="5" stroke-linecap="round" class="vseg"/>
        </svg>
      `;
      lockSegs = gaugeWrap.querySelectorAll(".vseg");

      const hintPill = document.createElement("div");
      hintPill.className = "phase-pill phase-go";
      hintPill.textContent = `CLUE: ${cfg.hint.toUpperCase()}`;

      hintBtn = document.createElement("button");
      hintBtn.type = "button";
      hintBtn.className = "btn btn-ghost btn-sm";
      hintBtn.textContent = "💡 Reveal 1 Letter";
      hintBtn.addEventListener("click", useLetterHint);

      topStrip.appendChild(gaugeWrap);
      topStrip.appendChild(hintPill);
      topStrip.appendChild(hintBtn);
      container.appendChild(topStrip);

      slotsWrap = document.createElement("div");
      slotsWrap.className = "wg-word-row";
      for (let i = 0; i < target.length; i++) {
        const box = document.createElement("div");
        box.className = "wg-letter-box";
        slotEls.push(box);
        slotsWrap.appendChild(box);
      }
      container.appendChild(slotsWrap);

      const kb = document.createElement("div");
      kb.className = "qwerty-kb";
      KB_ROWS.forEach((rowStr) => {
        const rowEl = document.createElement("div");
        rowEl.className = "qwerty-row";
        rowStr.split("").forEach((ch) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "qkey";
          b.textContent = ch;
          b.addEventListener("click", () => pickLetter(ch));
          keyBtns[ch] = b;
          rowEl.appendChild(b);
        });
        kb.appendChild(rowEl);
      });
      container.appendChild(kb);
      updateSlots(false);
    }

    global.addEventListener("keydown", onKeyDown);
    start();

    return {
      restart: start,
      pause: () => { paused = true; },
      resume: () => { paused = false; },
      unmount: () => {
        clearTimers();
        global.removeEventListener("keydown", onKeyDown);
      },
    };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "word-guess",
    title: "Word Vault",
    category: "Word Puzzle",
    group: "memory",
    cover: "assets/covers/word-guess.svg",
    summary: "50 word vaults with security gauge, reveal-letter hint & QWERTY support.",
    levels: LEVELS,
    mount,
  });
})(window);
