(function (global) {
  "use strict";

  const SYMBOLS = ["🐶", "🐱", "🦊", "🐸", "🐵", "🦁", "🐼", "🐯", "🐙", "🦄", "🐝", "🐬", "🦉", "🐢", "🦀"];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let pairs = 3, cols = 3;
    if (level > 40) { pairs = 15; cols = 5; }
    else if (level > 30) { pairs = 12; cols = 4; }
    else if (level > 20) { pairs = 10; cols = 5; }
    else if (level > 12) { pairs = 8; cols = 4; }
    else if (level > 5) { pairs = 6; cols = 4; }
    else if (level > 2) { pairs = 4; cols = 4; }

    const par = Math.max(pairs + 1, Math.round(pairs * 1.55) - Math.floor((level % 8) / 3));
    return {
      level,
      pairs,
      cols,
      par,
      objective: `Match ${pairs} pairs within par ${par} moves.`,
    };
  });

  function shuffle(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function mount(container, ctx, levelNum) {
    const cfg = LEVELS[levelNum - 1] || LEVELS[0];
    let moves = 0;
    let streak = 0;
    let matchedPairs = 0;
    let flipped = [];
    let locked = false;
    let peekUsed = false;
    let timerId = null;
    let cardEls = [];

    function clearPending() {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    }

    function handleFlip(cardEl) {
      if (locked || cardEl.classList.contains("flip") || cardEl.classList.contains("matched")) {
        return;
      }
      global.ArcadeSound.flip();
      cardEl.classList.add("flip");
      flipped.push(cardEl);
      if (flipped.length !== 2) return;

      moves += 1;
      ctx.updateStat("moves", String(moves));
      const [first, second] = flipped;

      if (first.dataset.symbol === second.dataset.symbol) {
        first.classList.add("matched");
        second.classList.add("matched");
        matchedPairs += 1;
        streak += 1;
        flipped = [];
        ctx.updateStat("pairs", `${matchedPairs}/${cfg.pairs}`);
        ctx.updateStat("streak", `x${streak}`);
        global.ArcadeSound.match();

        if (matchedPairs === cfg.pairs) {
          const stars = moves <= cfg.par ? 3 : moves <= cfg.par + 4 ? 2 : 1;
          ctx.onWin({ stars, summary: `Cleared ${cfg.pairs} pairs in ${moves} moves` });
        }
      } else {
        streak = 0;
        ctx.updateStat("streak", "x0");
        locked = true;
        timerId = setTimeout(() => {
          first.classList.remove("flip");
          second.classList.remove("flip");
          flipped = [];
          locked = false;
          timerId = null;
        }, 540);
      }
    }

    function start() {
      clearPending();
      moves = 0;
      streak = 0;
      matchedPairs = 0;
      flipped = [];
      locked = false;
      peekUsed = false;
      cardEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "moves", label: "Moves", value: "0" },
        { key: "pairs", label: "Pairs", value: `0/${cfg.pairs}` },
        { key: "streak", label: "Streak", value: "x0" },
      ]);

      const controls = document.createElement("div");
      controls.className = "ingame-bar";
      const peekBtn = document.createElement("button");
      peekBtn.type = "button";
      peekBtn.className = "btn btn-ghost btn-sm";
      peekBtn.textContent = "Quick Peek (1s)";
      peekBtn.addEventListener("click", () => {
        if (peekUsed || locked) return;
        peekUsed = true;
        peekBtn.disabled = true;
        peekBtn.textContent = "Peek Used";
        locked = true;
        global.ArcadeSound.flip();
        cardEls.forEach((c) => {
          if (!c.classList.contains("matched")) c.classList.add("flip");
        });
        timerId = setTimeout(() => {
          cardEls.forEach((c) => {
            if (!c.classList.contains("matched") && !flipped.includes(c)) c.classList.remove("flip");
          });
          locked = false;
          timerId = null;
        }, 900);
      });
      controls.appendChild(peekBtn);
      container.appendChild(controls);

      const deck = shuffle([...SYMBOLS.slice(0, cfg.pairs), ...SYMBOLS.slice(0, cfg.pairs)]);
      const grid = document.createElement("div");
      grid.className = "cm-grid";
      grid.style.setProperty("--cols", String(cfg.cols));
      grid.style.maxWidth = `${cfg.cols * 84}px`;

      const frag = document.createDocumentFragment();
      deck.forEach((sym) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "cm-card";
        card.dataset.symbol = sym;
        card.innerHTML = `
          <div class="cm-inner">
            <div class="cm-face cm-back">?</div>
            <div class="cm-face cm-front">${sym}</div>
          </div>
        `;
        card.addEventListener("click", () => handleFlip(card));
        cardEls.push(card);
        frag.appendChild(card);
      });

      grid.appendChild(frag);
      container.appendChild(grid);
    }

    start();
    return { restart: start, unmount: clearPending };
  }

  global.ArcadeGames = global.ArcadeGames || [];
  global.ArcadeGames.push({
    id: "card-match",
    title: "Card Matching",
    category: "Memory",
    group: "memory",
    cover: "assets/covers/card-match.svg",
    summary: "50 levels scaling from 3 to 15 pairs with streaks and emergency 1s peek.",
    levels: LEVELS,
    mount,
  });
})(window);
