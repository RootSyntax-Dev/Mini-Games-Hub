(function (global) {
  "use strict";

  const SYMBOLS = ["🐶", "🐱", "🦊", "🐸", "🐵", "🦁", "🐼", "🐯", "🐙", "🦄", "🐝", "🐬", "🦉", "🐢", "🦀"];

  const LEVELS = Array.from({ length: 50 }, (_, idx) => {
    const level = idx + 1;
    let pairs = 6, cols = 4;
    if (level > 40) { pairs = 15; cols = 5; }
    else if (level > 30) { pairs = 12; cols = 4; }
    else if (level > 20) { pairs = 10; cols = 5; }
    else if (level > 12) { pairs = 8; cols = 4; }

    const par = Math.max(pairs + 1, Math.round(pairs * 1.55) - Math.floor((level % 8) / 3));
    const previewMs = level <= 12 ? 1050 : level <= 25 ? 750 : level <= 38 ? 500 : 0;
    const maxMoves = level <= 12 ? null : Math.max(par + 4, Math.round(pairs * (level > 38 ? 1.85 : 2.25)));
    return {
      level,
      pairs,
      cols,
      par,
      previewMs,
      maxMoves,
      objective: maxMoves
        ? `Match ${pairs} pairs in at most ${maxMoves} moves (Par ${par}).`
        : `Match ${pairs} pairs within par ${par} moves.`,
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
    let paused = false;
    let peekUsed = false;
    let timerId = null;
    let pendingAction = null;
    let pendingLeftMs = 0;
    let pendingStartAt = 0;
    let cardEls = [];
    let gridEl = null;

    function fitBoard() {
      if (!gridEl) return;
      const vp = typeof ctx.getViewportSize === "function"
        ? ctx.getViewportSize()
        : { width: 340, height: 420, isLandscape: false };
      const totalCards = cfg.pairs * 2;
      let colsNow = cfg.cols;
      let rowsNow = Math.ceil(totalCards / colsNow);
      if (vp.isLandscape && rowsNow > colsNow) {
        const swappedCols = rowsNow;
        if (Math.ceil(totalCards / swappedCols) <= colsNow) {
          rowsNow = Math.ceil(totalCards / swappedCols);
          colsNow = swappedCols;
        }
      }
      const gap = vp.width < 380 || vp.height < 420 ? 5 : 8;
      const availH = Math.max(140, vp.height - 46);
      const maxByW = (vp.width - gap * (colsNow - 1)) / colsNow;
      const maxByH = ((availH - gap * (rowsNow - 1)) / rowsNow) / 1.06;
      const minCell = vp.isLandscape ? 28 : 34;
      const cellW = Math.max(minCell, Math.min(92, Math.floor(Math.min(maxByW, maxByH))));
      const targetW = cellW * colsNow + gap * (colsNow - 1);
      gridEl.style.setProperty("--cols", String(colsNow));
      gridEl.style.gap = `${gap}px`;
      gridEl.style.width = `${Math.min(vp.width, targetW)}px`;
    }

    function clearPending() {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      pendingAction = null;
      pendingLeftMs = 0;
    }

    function scheduleTimed(fn, ms) {
      clearPending();
      pendingAction = fn;
      pendingLeftMs = ms;
      pendingStartAt = Date.now();
      timerId = setTimeout(() => {
        const act = pendingAction;
        clearPending();
        if (typeof act === "function") act();
      }, ms);
    }

    function handleFlip(cardEl) {
      if (paused || locked || cardEl.classList.contains("flip") || cardEl.classList.contains("matched")) {
        return;
      }
      global.ArcadeSound.flip();
      cardEl.classList.add("flip");
      flipped.push(cardEl);
      if (flipped.length !== 2) return;

      moves += 1;
      ctx.updateStat("moves", cfg.maxMoves ? `${moves}/${cfg.maxMoves}` : String(moves));
      const [first, second] = flipped;

      if (first.dataset.symbol === second.dataset.symbol) {
        first.classList.add("matched");
        second.classList.add("matched");
        matchedPairs += 1;
        streak += 1;
        flipped = [];
        ctx.updateStat("pairs", `${matchedPairs}/${cfg.pairs}`);
        ctx.updateStat("streak", `x${streak}`);
        if (typeof ctx.updateProgress === "function") {
          ctx.updateProgress(matchedPairs / cfg.pairs, `${matchedPairs} / ${cfg.pairs} Pairs`);
        }
        global.ArcadeSound.match();

        if (matchedPairs === cfg.pairs) {
          const stars = moves <= cfg.par ? 3 : moves <= cfg.par + 4 ? 2 : 1;
          ctx.onWin({ stars, summary: `Cleared ${cfg.pairs} pairs in ${moves} moves` });
        }
      } else {
        streak = 0;
        ctx.updateStat("streak", "x0");
        if (cfg.maxMoves && moves >= cfg.maxMoves) {
          locked = true;
          global.ArcadeSound.oops();
          scheduleTimed(() => {
            ctx.onFail({ summary: `Out of moves (${moves}/${cfg.maxMoves}) · Matched ${matchedPairs}/${cfg.pairs}` });
          }, 420);
          return;
        }
        locked = true;
        scheduleTimed(() => {
          first.classList.remove("flip");
          second.classList.remove("flip");
          flipped = [];
          locked = false;
        }, 520);
      }
    }

    function start() {
      clearPending();
      moves = 0;
      streak = 0;
      matchedPairs = 0;
      flipped = [];
      locked = false;
      paused = false;
      peekUsed = false;
      cardEls = [];
      container.innerHTML = "";

      ctx.initStats([
        { key: "moves", label: "Moves", value: cfg.maxMoves ? `0/${cfg.maxMoves}` : "0" },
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
        if (paused || peekUsed || locked) return;
        peekUsed = true;
        peekBtn.disabled = true;
        peekBtn.textContent = "Peek Used";
        locked = true;
        global.ArcadeSound.flip();
        cardEls.forEach((c) => {
          if (!c.classList.contains("matched")) c.classList.add("flip");
        });
        scheduleTimed(() => {
          cardEls.forEach((c) => {
            if (!c.classList.contains("matched") && !flipped.includes(c)) c.classList.remove("flip");
          });
          locked = false;
        }, 900);
      });
      controls.appendChild(peekBtn);
      container.appendChild(controls);

      const deck = shuffle([...SYMBOLS.slice(0, cfg.pairs), ...SYMBOLS.slice(0, cfg.pairs)]);
      gridEl = document.createElement("div");
      gridEl.className = "cm-grid";
      gridEl.style.setProperty("--cols", String(cfg.cols));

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

      gridEl.appendChild(frag);
      container.appendChild(gridEl);
      fitBoard();

      if (cfg.previewMs > 0) {
        locked = true;
        cardEls.forEach((c) => c.classList.add("flip"));
        scheduleTimed(() => {
          cardEls.forEach((c) => c.classList.remove("flip"));
          locked = false;
        }, cfg.previewMs);
      }
    }

    const offResize = typeof ctx.onResize === "function" ? ctx.onResize(fitBoard) : () => {};
    start();
    return {
      restart: start,
      pause: () => {
        paused = true;
        if (timerId !== null && pendingAction) {
          clearTimeout(timerId);
          timerId = null;
          pendingLeftMs = Math.max(80, pendingLeftMs - (Date.now() - pendingStartAt));
        }
      },
      resume: () => {
        paused = false;
        if (timerId === null && pendingAction && pendingLeftMs > 0) {
          scheduleTimed(pendingAction, pendingLeftMs);
        }
      },
      unmount: () => {
        offResize();
        clearPending();
      },
    };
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
