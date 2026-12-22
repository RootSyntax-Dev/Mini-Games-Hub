(function (global) {
  "use strict";

  const RAW_CATALOG = [
    // Existing 15 Games (6 Arcade, 5 Puzzle, 1 Board, 3 Word & Memory)
    { id: "block-drop", title: "Block Drop", category: "Arcade", group: "arcade", summary: "50 falling-block stages with ghost preview, Hold slot, hard drop & combos." },
    { id: "sudoku-vault", title: "Sudoku Vault", category: "Logic Grid", group: "puzzle", summary: "50 unique-solution Sudoku grids (4x4, 6x6 & 9x9) with pencil notes & hints." },
    { id: "brick-breaker", title: "Brick Breaker", category: "Arcade", group: "arcade", summary: "50 dynamic paddle-and-ball arenas with armored bricks & MULTI-ball drops." },
    { id: "snake-arcade", title: "Snake Classic", category: "Arcade", group: "arcade", summary: "50 progressive orb hunts with golden pickups & 6 arena barrier layouts." },
    { id: "merge-numbers", title: "2048 Merge", category: "Number Logic", group: "puzzle", summary: "Slide & merge matching tiles across 50 escalating targets from 128 to 4096." },
    { id: "minesweeper", title: "Minesweeper", category: "Logic Grid", group: "puzzle", summary: "50 safe-opening minefields with flood-fill reveals, flags & chord sweeping." },
    { id: "flappy-dodge", title: "Flappy Dodge", category: "Arcade", group: "arcade", summary: "50 precision flight courses with bounded gaps & moving Expert gates." },
    { id: "space-blitz", title: "Asteroid Dodge", category: "Arcade", group: "arcade", summary: "50 starfighter defense waves with plasma blasters & Crimson Boss meteors." },
    { id: "word-guess", title: "Word Vault", category: "Word Puzzle", group: "memory", summary: "50 5-letter deduction vaults with color clues, QWERTY pad & shield gauge." },
    { id: "card-match", title: "Card Matching", category: "Memory", group: "memory", summary: "50 memory card challenges with preview flashes, streaks & Quick Peek." },
    { id: "sliding-puzzle", title: "Tile Slider", category: "Spatial Logic", group: "puzzle", summary: "50 guaranteed-solvable 3x3 to 5x5 boards with swipe & Manhattan hints." },
    { id: "pattern-memory", title: "Pattern Memory", category: "Sequence Memory", group: "memory", summary: "50 rhythm recall stages scaling cleanly from 4 pads up to 6-pad speed trials." },
    { id: "whack-goblin", title: "Whack-a-Goblin", category: "Reflex", group: "arcade", summary: "50 burrow-bonking reflex rounds with Golden Kings, combo strikes & bombs." },
    { id: "math-sprint", title: "Math Sprint", category: "Arithmetic", group: "puzzle", summary: "50 timed math sprints scaling from +/− to two-step algebra equations." },
    { id: "tactical-grid", title: "Tic-Tac-Toe Tactical", category: "Strategy", group: "board", summary: "50 best-of-3 & best-of-5 AI duels across 3x3, 4x4 & 5x5 blocked arenas." },

    // 8 New Arcade & Action Games
    { id: "neon-pong", title: "Neon Pong Duel", category: "Arcade", group: "arcade", summary: "High-speed neon table-tennis rallies vs. AI with spin angles & speedups." },
    { id: "bubble-shooter", title: "Bubble Shooter", category: "Arcade", group: "arcade", summary: "Aim plasma bubbles to match 3+ colors and drop clusters cleanly." },
    { id: "alien-swarm", title: "Space Invaders Swarm", category: "Arcade", group: "arcade", summary: "Defend bunker shields and blast descending alien formations wave by wave." },
    { id: "stack-tower", title: "3D Stack Tower", category: "Arcade", group: "arcade", summary: "Time one-tap drops to align & stack razor-sharp tower blocks skyward." },
    { id: "blade-slicer", title: "Blade Slicer", category: "Arcade", group: "arcade", summary: "Swipe rapidly across flying neon orbs & combos while dodging bombs." },
    { id: "lane-dash", title: "Highway Lane Dash", category: "Arcade", group: "arcade", summary: "Switch across 3 high-speed lanes dodging blockers & grabbing turbo cells." },
    { id: "helix-drop", title: "Helix Drop", category: "Arcade", group: "arcade", summary: "Rotate 3D helix ring gaps cleanly to guide the bouncing orb downward." },
    { id: "cyber-pinball", title: "Cyber Pinball", category: "Arcade", group: "arcade", summary: "Dual-flipper neon pinball table with bumpers, drop targets & multipliers." },

    // 8 New Puzzle & Logic Games
    { id: "nonogram-grid", title: "Nonogram Picross", category: "Logic Grid", group: "puzzle", summary: "Decode row and column clue numbers to uncover pixel matrices cleanly." },
    { id: "pipe-flow", title: "Pipe Flow Connect", category: "Circuit Puzzle", group: "puzzle", summary: "Rotate conduit bends and tees to power every reactor core in sequence." },
    { id: "sokoban-push", title: "Sokoban Crate Pusher", category: "Spatial Logic", group: "puzzle", summary: "Push heavy reactor crates onto floor pads using smart corridor planning." },
    { id: "water-sort", title: "Color Tube Sort", category: "Sorting Logic", group: "puzzle", summary: "Pour glowing liquids between glass tubes until every color sits pure." },
    { id: "laser-mirror", title: "Laser Mirror Bounce", category: "Optics Logic", group: "puzzle", summary: "Rotate 45-degree prisms to ricochet laser beams into all crystal targets." },
    { id: "unblock-exit", title: "Unblock Car Exit", category: "Sliding Logic", group: "puzzle", summary: "Slide blocking vehicles in tight lanes to clear a path for the red car." },
    { id: "hexa-fit", title: "Hexa Block Fit", category: "Shape Logic", group: "puzzle", summary: "Place colorful polyomino blocks neatly to fill every target board slot." },
    { id: "island-bridges", title: "Island Bridges (Hashi)", category: "Link Logic", group: "puzzle", summary: "Build non-crossing single and double bridges matching island counts." },

    // 5 New Board & Strategy Games
    { id: "reversi-flip", title: "Reversi / Othello", category: "Board Strategy", group: "board", summary: "Outflank AI discs across an 8x8 board to flip rows and claim corners." },
    { id: "checkers-pro", title: "Checkers / Draughts", category: "Board Strategy", group: "board", summary: "Diagonal captures, multi-jumps & King promotions against smart AI." },
    { id: "chess-mate", title: "Chess Mate Puzzles", category: "Board Tactics", group: "board", summary: "Solve 50 authentic Mate-in-1 and tactical checkmate puzzles on 8x8 boards." },
    { id: "naval-radar", title: "Naval Radar (Battleship)", category: "Board Deduction", group: "board", summary: "Scan radar grids and sink the hidden enemy fleet within torpedo budget." },
    { id: "dots-boxes", title: "Dots & Boxes", category: "Territory Strategy", group: "board", summary: "Draw connecting edges to close boxes, chain captures & beat the AI." },

    // 4 New Word, Memory & Reflex Games
    { id: "word-search", title: "Word Search Matrix", category: "Word Search", group: "memory", summary: "Swipe across letter grids horizontally, vertically & diagonally to spot words." },
    { id: "word-rescue", title: "Word Rescue (Hangman)", category: "Word Cipher", group: "memory", summary: "Crack secret themed words letter by letter before shield integrity breaks." },
    { id: "chimp-memory", title: "Chimp Number Memory", category: "Visual Memory", group: "memory", summary: "Memorize scattered 1..N number positions in a flash, then tap in order." },
    { id: "target-reflex", title: "Aim Reflex Trainer", category: "Reflex Memory", group: "memory", summary: "Snap-click shrinking precision targets before decay to build combo streaks." },
  ];

  global.ArcadeCatalog = RAW_CATALOG.map((g) => ({
    ...g,
    cover: `./assets/covers/${g.id}.svg`,
    script: `./js/games/${g.id}.js`,
    totalLevels: 50,
  }));
})(window);
