# ARCADE — 40 Unique Games · 2,000 Progressive Levels

Browser gaming platform built with **Vanilla HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, Web Audio API, SVG assets, and `localStorage`** — preserving the **ARCADE** name, crimson accent theme (`#e11d48`), and controller logo intact.

## Live Preview

Play live on GitHub Pages: https://rootsyntax-dev.github.io/Mini-Games-Hub/

---

## Core V6.0 Architecture

- **Lazy-Loaded 60 FPS Engine (`js/catalog.js` & `js/app.js`):** Boot loads only 6 lightweight core scripts alongside a 40-game `ArcadeCatalog` manifest. Individual game modules (`js/games/<id>.js`) dynamically inject on demand when launched and cleanly tear down every `requestAnimationFrame`, interval, timeout, and window listener on `unmount()`.
- **Full-Bleed `16:9` 3D Arcade Covers & Clean Cards:** Edge-to-edge `480×270` isometric/3D-perspective SVG banners paired with clean cards (Title, 1-line Summary, uniform `6px` progress bar, `Play Lv X` + `Levels`).
- **Category Filters:** `All (40)`, `Favorites`, `Arcade (14)`, `Puzzle (13)`, `Board (6)`, and `Word & Memory (7)`.
- **Live In-Game Stage Progress Bar & Natural Pacing:** Slim crimson-to-emerald HUD completion meter across all 40 games, `750ms` result reveal pacing, and 5-stage **Chapter Milestone** checkpoints (`Lv 5, 10, ..., 50`).

---

## All 40 Unique Games (50 Stages Each = 2,000 Levels)

### Arcade (14)
- **Brick Breaker** (`brick-breaker.js`)
- **Flappy Dodge** (`flappy-dodge.js`)
- **Snake Classic** (`snake-arcade.js`)
- **Asteroid Dodge** (`space-blitz.js`)
- **Block Drop** (`block-drop.js`)
- **Whack-a-Goblin** (`whack-goblin.js`)
- **Neon Pong Duel** (`neon-pong.js`)
- **Bubble Shooter** (`bubble-shooter.js`)
- **Space Invaders Swarm** (`alien-swarm.js`)
- **3D Stack Tower** (`stack-tower.js`)
- **Blade Slicer** (`blade-slicer.js`)
- **Highway Lane Dash** (`lane-dash.js`)
- **Helix Drop** (`helix-drop.js`)
- **Cyber Pinball** (`cyber-pinball.js`)

### Puzzle (13)
- **Sudoku Vault** (`sudoku-vault.js`)
- **2048 Merge** (`merge-numbers.js`)
- **Minesweeper** (`minesweeper.js`)
- **Tile Slider** (`sliding-puzzle.js`)
- **Math Sprint** (`math-sprint.js`)
- **Nonogram Picross** (`nonogram-grid.js`)
- **Pipe Flow Connect** (`pipe-flow.js`)
- **Sokoban Crate Pusher** (`sokoban-push.js`)
- **Color Tube Sort** (`water-sort.js`)
- **Laser Mirror Bounce** (`laser-mirror.js`)
- **Unblock Car Exit** (`unblock-exit.js`)
- **Hexa Block Fit** (`hexa-fit.js`)
- **Island Bridges (Hashi)** (`island-bridges.js`)

### Board (6)
- **Tic-Tac-Toe Tactical** (`tactical-grid.js`)
- **Reversi / Othello** (`reversi-flip.js`)
- **Checkers / Draughts** (`checkers-pro.js`)
- **Chess Mate Puzzles** (`chess-mate.js`)
- **Naval Radar (Battleship)** (`naval-radar.js`)
- **Dots & Boxes** (`dots-boxes.js`)

### Word & Memory (7)
- **Word Vault** (`word-guess.js`)
- **Card Matching** (`card-match.js`)
- **Pattern Memory** (`pattern-memory.js`)
- **Word Search Matrix** (`word-search.js`)
- **Word Rescue (Hangman)** (`word-rescue.js`)
- **Chimp Number Memory** (`chimp-memory.js`)
- **Aim Reflex Trainer** (`target-reflex.js`)
