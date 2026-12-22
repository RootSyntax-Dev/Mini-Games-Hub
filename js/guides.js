(function (global) {
  "use strict";

  const GUIDES = {
    "card-match": {
      objective: "Flip cards two at a time and match every symbol pair before running out of moves.",
      howTo: [
        "Early levels briefly reveal the board at launch — memorize where pairs sit!",
        "Tap any two face-down cards to compare symbols. Matched pairs stay lit.",
        "Build consecutive match streaks for 3-star efficiency.",
      ],
      controls: "Tap / Click cards · Use Quick Peek (once per level) if stuck.",
      scoring: "3★ = within par moves · Bonus XP for first-time clears & 3★.",
      failCondition: "Exceeding the level's move budget on standard/expert tiers fails the stage.",
      tutorial: [
        { title: "Memorize the Flash", text: "Each stage opens with a brief peek of the symbols before flipping face-down." },
        { title: "Match Pairs Cleanly", text: "Tap two cards to flip them. Chaining consecutive matches builds your streak!" },
        { title: "Watch Your Moves", text: "Intermediate and higher levels enforce a move budget — use Quick Peek wisely." },
      ],
    },
    "merge-numbers": {
      objective: "Slide and merge identical number tiles until you forge the target tile (64 up to 2048).",
      howTo: [
        "Swipe on the board, use the D-pad, or press Arrow / WASD keys to slide all tiles.",
        "Two touching tiles with the same number merge into double their value.",
        "Use Undo Move once if a slide traps your biggest tile.",
      ],
      controls: "Swipe / D-pad / Arrow keys / WASD.",
      scoring: "Merged tile values add to your score. Finish under par moves for 3★.",
      failCondition: "Board fills completely with no valid merges left.",
      tutorial: [
        { title: "Keep Corners Anchored", text: "Swipe or press Arrows/WASD to slide all tiles toward one corner." },
        { title: "Merge Upward", text: "Matching tiles combine (2+2→4, 4+4→8) up to the stage goal." },
        { title: "One-Step Safety", text: "Tap Undo Move to step back one slide anytime before completion." },
      ],
    },
    "sliding-puzzle": {
      objective: "Arrange numbered tiles in order from 1 upward with the blank space at bottom-right.",
      howTo: [
        "Tap any tile in the same row or column as the blank gap to slide one or multiple tiles at once.",
        "Green-tinted tiles show pieces already locked into their solved slot.",
        "Stuck on a corner? Tap Hint to highlight the strongest tile move.",
      ],
      controls: "Tap/Click tile · Arrow keys / WASD.",
      scoring: "Finish at or below Par moves without excessive hints for 3★.",
      failCondition: "No move-limit failure — optimize moves for a 3-star rating!",
      tutorial: [
        { title: "Slide Aligned Rows", text: "You can tap a tile up to several spots away in the blank's row/column to slide all at once." },
        { title: "Solve Top-to-Bottom", text: "Lock the top row first, then the left column, turning a 4×4 into a 3×3." },
        { title: "Need a Nudge?", text: "Tap 💡 Next Tile Hint anytime to highlight a smart move toward the solution." },
      ],
    },
    "pattern-memory": {
      objective: "Watch the glowing pad sequence carefully and repeat every beat back in exact order.",
      howTo: [
        "Press Start Sequence to begin. During WATCH rounds, hands off the pads!",
        "Once YOUR TURN turns green, tap the colored pads in the exact order they flashed.",
        "Higher levels increase sequence rounds, speed, and add extra pads.",
      ],
      controls: "Tap pads · Number keys 1–4 (1–6 on 6-pad stages).",
      scoring: "Complete every target round in the stage cleanly to earn 3★.",
      failCondition: "Clicking a wrong pad during your turn fails the run.",
      tutorial: [
        { title: "Wait for YOUR TURN", text: "Watch closely while pads flash — input stays locked until the badge turns green." },
        { title: "Repeat Every Beat", text: "Each round appends one new signal to the existing sequence." },
        { title: "Fast Key Controls", text: "On desktop, keys 1–4 (or 1–6 on advanced boards) trigger pads cleanly." },
      ],
    },
    "minesweeper": {
      objective: "Reveal every safe square without triggering any hidden mine.",
      howTo: [
        "Your very first tap is ALWAYS guaranteed safe and opens a clear starter zone.",
        "Numbers tell you how many mines touch that tile across all 8 neighbors.",
        "Toggle Flag Mode (or right-click) to mark suspected mines; tap a satisfied number to Chord-Reveal neighbors!",
      ],
      controls: "Tap/Left-click reveal · Flag Mode / Right-click flag · Tap number to chord.",
      scoring: "Clear all safe tiles under par time for 3★.",
      failCondition: "Revealing any hidden mine ends the sweep immediately.",
      tutorial: [
        { title: "First Click Safe", text: "Tap anywhere first — mines only spawn around your safe opening!" },
        { title: "Read Neighbor Clues", text: "Each number counts adjacent mines. Flag obvious corners first." },
        { title: "Speed Chord", text: "Once enough flags touch a numbered square, tap the number again to clear the rest!" },
      ],
    },
    "lights-out": {
      objective: "Turn every circuit node OFF within the level's move budget.",
      howTo: [
        "Clicking any node toggles itself plus up, down, left, and right neighbors.",
        "Nodes marked ON are white; turn every square dark (OFF).",
        "Use Undo to backtrack cleanly, or Optimal Hint to reveal an exact solution press.",
      ],
      controls: "Tap/Click switches · Undo & Optimal Hint buttons.",
      scoring: "Solve within Par without using hints for 3★.",
      failCondition: "Exceeding the circuit's maximum allowed moves fails Advanced+ tiers.",
      tutorial: [
        { title: "Plus-Shaped Toggle", text: "Every press flips 5 nodes (center + 4 orthogonal neighbors) or fewer on edges." },
        { title: "Order Doesn't Matter", text: "Pressing the same switch twice cancels out. Work row by row downward!" },
        { title: "Built-In Solver Hint", text: "Tap 💡 Optimal Hint anytime to highlight a mathematically valid next press." },
      ],
    },
    "code-breaker": {
      objective: "Deduce the hidden color code using exact and misplaced peg clues before tries run out.",
      howTo: [
        "Tap any slot in the active row (or press Left/Right), pick a color swatch below, then press Submit.",
        "Green feedback dot = Right color in the exact spot. Amber dot = Right color in a different spot.",
        "Check the Rules pill: Levels 1–14 use Unique colors only; Level 15+ allows duplicate colors!",
      ],
      controls: "Tap slots & color swatches · Keys 1–6 & Enter to submit.",
      scoring: "Solve in half the max tries for 3★.",
      failCondition: "Using all attempts without an exact match reveals the code and fails.",
      tutorial: [
        { title: "Fill & Submit", text: "Pick colors for each slot, then tap Submit to test your hypothesis." },
        { title: "Read the Dots", text: "Green dots count exact matches; Amber dots count right colors in wrong slots." },
        { title: "Check Duplicate Rule", text: "Stages 1–14 never repeat colors. Stage 15+ can repeat colors!" },
      ],
    },
    "snake-arcade": {
      objective: "Steer the snake to eat glowing energy orbs without hitting walls, barriers, or your tail.",
      howTo: [
        "Swipe, tap the D-pad, or press Arrow / WASD keys to launch and turn.",
        "Bonus Golden Orbs occasionally spawn for extra orb credit (+2) before fading!",
        "Higher levels increase speed slightly and introduce barrier layouts you must route around.",
      ],
      controls: "Arrow keys / WASD / Swipe canvas / On-screen D-pad · Space/P pauses.",
      scoring: "Collect all required stage orbs (speed & golden pickups earn bonus progress).",
      failCondition: "Colliding with arena walls, slate barriers, or your own tail ends the run.",
      tutorial: [
        { title: "Tap Direction to Launch", text: "The arena waits until your first swipe, D-pad tap, or key press." },
        { title: "Buffer Sharp Turns", text: "Up to 2 rapid inputs queue cleanly so tight U-turns never skip a cell." },
        { title: "Dodge Slate Barriers", text: "Check barrier layouts on Level 16+ and grab flashing Gold Orbs for +2!" },
      ],
    },
    "whack-goblin": {
      objective: "Bonk popping goblins cleanly to hit the score target before the countdown hits zero.",
      howTo: [
        "Goblin (😈) = +1 pt · Golden King (👑) = +3 pts · Bomb (💣) = −2 pts!",
        "Keep combo streaks going without hitting bombs to finish fast with time to spare.",
        "Level 21+ expands to a 12-burrow grid with faster multi-spawn waves.",
      ],
      controls: "Tap/Click burrows directly on touch or mouse.",
      scoring: "Finish with ≥35% time left for 3★.",
      failCondition: "Timer reaches 0 before reaching the level's point goal.",
      tutorial: [
        { title: "Spot Kings & Bombs", text: "Smashing 👑 Kings gives +3 points, while tapping 💣 Bombs deducts 2!" },
        { title: "Chain Fast Combos", text: "Hit 3 goblins quickly without bombing to trigger +1 bonus momentum." },
        { title: "Beat the Clock", text: "Reach the target score before the stage timer expires." },
      ],
    },
    "reaction-trap": {
      objective: "Tap the button matching the prompt rule before the countdown fuse runs out!",
      howTo: [
        "By default, tap the INK COLOR (the color the text is drawn in — ignore what the word says!).",
        "On Trick Mode (Level 20+), the rule banner can flip to TAP WORD MEANING — read fast!",
        "Keys 1–4 map directly to the 4 color buttons on keyboard.",
      ],
      controls: "Tap colored buttons · Keys 1–4.",
      scoring: "Clear the full streak without mistaps or timeouts for 3★.",
      failCondition: "Tapping the wrong color or letting a card's fuse burn down ends the run.",
      tutorial: [
        { title: "Ignore the Word Trap", text: "If BLUE is painted in Red ink and the pill says TAP INK COLOR, tap RED!" },
        { title: "Watch Rule Flips", text: "Starting at Stage 20, the pill switches dynamically between INK and WORD." },
        { title: "Beat the Fuse", text: "Each card resets the countdown fuse — stay calm and accurate." },
      ],
    },
    "brick-breaker": {
      objective: "Bounce the energy ball off your paddle to shatter every neon brick cleanly.",
      howTo: [
        "Tap/click the arena or press Space to launch the ball.",
        "Move the paddle by dragging anywhere on the canvas, sliding mouse, or using Arrow/AD keys.",
        "Armored steel bricks take 2 hits; hitting bricks builds combo points across varied formations.",
      ],
      controls: "Touch drag / Mouse move / Arrow keys / AD · Space to launch.",
      scoring: "Clear all bricks with all 3 lives remaining for 3★.",
      failCondition: "Dropping the ball past the bottom paddle 3 times (0 lives left) fails.",
      tutorial: [
        { title: "Steer & Aim Angles", text: "Hitting near the paddle's outer edges sends the ball at sharper angles." },
        { title: "Crack Armored Bricks", text: "Glowing double-bordered bricks need 2 hits — aim above them to multi-bounce!" },
        { title: "Protect All 3 Lives", text: "Keep all 3 lives intact through completion to lock in 3 stars." },
      ],
    },
    "flappy-dodge": {
      objective: "Tap or flap to fly cleanly through the target number of neon gates.",
      howTo: [
        "Tap anywhere on the arena, tap the big FLAP button, or press Space/Up to gain lift.",
        "Gate heights step smoothly so every next gate is reachable; Level 31+ adds gentle moving gates!",
        "Clearing the required gate count finishes the stage immediately.",
      ],
      controls: "Tap arena / FLAP button / Space / Up / W.",
      scoring: "Complete the stage target cleanly for 3★.",
      failCondition: "Touching the floor, ceiling, or any green pipe ends the flight.",
      tutorial: [
        { title: "Rhythmic Short Taps", text: "Small controlled taps hold steady altitude better than frantic mashing." },
        { title: "Read Upcoming Gates", text: "Higher stages gently oscillate later gates — time your flap toward center." },
        { title: "Reach Target Gates", text: "Fly cleanly past the stage's gate goal to unlock the next level." },
      ],
    },
    "word-guess": {
      objective: "Crack the secret 5-letter vault word using color clues before all shields break.",
      howTo: [
        "Enter any 5-letter guess via the on-screen QWERTY pad or keyboard and tap GO / Enter.",
        "Green = exact letter & spot · Amber = right letter, wrong spot · Dim = not in word.",
        "Duplicate guesses warn cleanly without spending a shield; use 💡 Hint to reveal a spot.",
      ],
      controls: "On-screen QWERTY pad (GO / ⌫) · Physical keyboard A–Z, Backspace, Enter.",
      scoring: "Crack the word in 3 tries without a hint for 3★.",
      failCondition: "Using all 6 shields (5 shields on Expert Lv 38+) without matching locks the vault.",
      tutorial: [
        { title: "Check the Category Clue", text: "The top badge hints at the word's theme (e.g. FOOD, SPACE, TECH)." },
        { title: "Submit 5-Letter Rows", text: "Type 5 letters and tap GO (or Enter). Green locks exact spots; Amber marks misplaced letters." },
        { title: "Guard All Shields", text: "Expert levels (Lv 38+) trim shields from 6 to 5 — use 💡 Hint if trapped!" },
      ],
    },
    "math-sprint": {
      objective: "Solve rapid-fire math equations before the countdown fuse burns down.",
      howTo: [
        "Check the equation (or missing operand like 7 + ? = 15 on advanced tiers) and tap the right choice.",
        "On desktop, keys 1–4 select the 4 answer tiles left-to-right / top-to-bottom.",
        "Early tiers test +/−; higher tiers introduce ×, ÷, and multi-step mental arithmetic.",
      ],
      controls: "Tap answer choice · Keys 1–4.",
      scoring: "Solve the stage's target count with 0 mistakes for 3★.",
      failCondition: "Picking a wrong answer or running out of fuse time fails immediately.",
      tutorial: [
        { title: "Beat the Fuse Bar", text: "Each new equation resets the timer bar — answer accurately before it empties." },
        { title: "Eliminate Wrong Units", text: "Check the last digit (e.g. 7×8 ends in 6) for instant 4-choice eliminations!" },
        { title: "Quick Keys 1–4", text: "On keyboard, keys 1–4 correspond cleanly to all four choices." },
      ],
    },
  };

  function validateAllLevels(gamesList) {
    const issues = [];
    const list = gamesList || global.ArcadeGames || [];
    if (list.length !== 14) {
      issues.push(`Expected 14 games, found ${list.length}`);
    }
    list.forEach((g) => {
      if (!GUIDES[g.id]) issues.push(`Missing guide/tutorial for ${g.id}`);
      if (!Array.isArray(g.levels) || g.levels.length !== 50) {
        issues.push(`${g.id}: expected 50 levels`);
        return;
      }
      g.levels.forEach((lv, idx) => {
        if (!lv || lv.level !== idx + 1) issues.push(`${g.id} index ${idx}: level number mismatch`);
        if (typeof lv.objective !== "string" || lv.objective.trim().length < 8) {
          issues.push(`${g.id} Lv ${idx + 1}: missing objective`);
        }
        if (g.id === "card-match" && (!lv.pairs || lv.pairs * 2 > 30)) {
          issues.push(`card-match Lv ${lv.level}: invalid pairs`);
        }
        if (g.id === "minesweeper" && lv.mines >= lv.rows * lv.cols - 9) {
          issues.push(`minesweeper Lv ${lv.level}: too many mines for safe 3x3 opening`);
        }
        if (g.id === "lights-out") {
          if (!Array.isArray(lv.solution) || lv.solution.length < 1) {
            issues.push(`lights-out Lv ${lv.level}: missing solution`);
          } else {
            const seenCoords = new Set(lv.solution.map(([r, c]) => `${r},${c}`));
            if (seenCoords.size !== lv.solution.length) {
              issues.push(`lights-out Lv ${lv.level}: duplicate solution toggles`);
            }
          }
        }
        if (g.id === "card-match" && lv.maxMoves && lv.maxMoves < lv.pairs) {
          issues.push(`card-match Lv ${lv.level}: impossible move cap`);
        }
        if (g.id === "code-breaker" && !lv.allowRepeats && lv.slots > lv.colors) {
          issues.push(`code-breaker Lv ${lv.level}: unique slots exceed color count`);
        }
        if (g.id === "sliding-puzzle" && ![3, 4, 5].includes(lv.size)) {
          issues.push(`sliding-puzzle Lv ${lv.level}: invalid size`);
        }
        if (g.id === "word-guess" && (!lv.word || !/^[A-Z]{5}$/.test(lv.word))) {
          issues.push(`word-guess Lv ${lv.level}: expected 5 uppercase letters, got ${lv.word}`);
        }
        if (g.id === "snake-arcade" && Array.isArray(lv.walls)) {
          const blockedSpawn = lv.walls.some(([r, c]) => r === 8 && c >= 2 && c <= 7);
          if (blockedSpawn) issues.push(`snake-arcade Lv ${lv.level}: barrier blocks snake spawn lane`);
        }
        if (g.id === "whack-goblin" && lv.goal > Math.floor((lv.timeSec * 1000) / lv.spawnMs) * 2) {
          issues.push(`whack-goblin Lv ${lv.level}: unreachable goal`);
        }
        if (g.id === "flappy-dodge" && (lv.gap < 70 || lv.speed <= 0 || lv.goal < 1)) {
          issues.push(`flappy-dodge Lv ${lv.level}: invalid gate config`);
        }
        if (g.id === "brick-breaker" && (lv.paddleW < 40 || lv.rows < 1 || lv.cols < 1)) {
          issues.push(`brick-breaker Lv ${lv.level}: invalid arena config`);
        }
      });
    });
    return { ok: issues.length === 0, issues };
  }

  global.ArcadeGuides = {
    GUIDES,
    getGuide: (gameId) => GUIDES[gameId] || null,
    validateAllLevels,
  };
})(window);
