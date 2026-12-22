# ARCADE — 16 Offline Games · 800 Progressive Levels

Browser gaming platform built with **Vanilla HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, Web Audio API, SVG assets, and `localStorage`** — preserving the **ARCADE** name, crimson accent theme (`#e11d48`), and controller logo intact.

## Live Preview

Play live on GitHub Pages: https://rootsyntax-dev.github.io/Mini-Games-Hub/

---

## Core V5.0 Features

- **Clean Handcrafted Header & Rounded Profile System:** Single compact navbar (`Home`, `Games`, `Badges`, `Progress`), SFX toggle, and circular **Player Avatar + Level** trigger opening the dedicated **Player Profile & Settings** drawer. Features 12 expressive custom SVG avatars plus a **Upload Photo** cropper compressing custom photos onto an offscreen `128×128` WebP/JPEG canvas.
- **Natural Pacing & Chapter Milestones:** Every stage plays a `750ms` on-board win/fail animation before displaying the result dialog, with compact **Chapter Milestone** checkpoints every 5 stages (Stages 5, 10, ..., 50) across 10 sector chapters.
- **16 High-Retention Games & 800 Balanced Levels:** Expanded catalog featuring **Block Drop**, **Sudoku Vault** (unique-solution `4×4`/`6×6`/`9×9`), **Asteroid Dodge**, and **Tic-Tac-Toe Tactical** (`3×3` minimax & `4×4` Connect-4), alongside upgraded **Brick Breaker** (`MULTI`-ball drops) and **2048 Merge** (scaling to `4096`).
- **Studio-Grade Custom SVG Banners:** 16 crisp `400×180` layered geometric vector banners built purely with gradients and strokes for instant offline rendering.
- **Unified HUD, Structured Rules & Tutorials:** Clean `[Pause/Resume] [Try Again] [⋮ More]` actions, viewport-safe scrollable **How to Play** modal, 3-step first-time **Interactive Tutorials**, swipe-first touch play (`Show Touch D-Pad` optional toggle), real played-only Progress tracking, circular medallion Badges, and schema-validated JSON backups.

---

## Architecture

```text
Mini Games Hub/
├── index.html                  # Single-page shell (Home, Library, Badges, Progress, Profile/Settings, Play HUD)
├── README.md                   # Documentation & launch guide
├── assets/
│   ├── favicon.svg             # Browser tab ARCADE logo
│   └── covers/*.svg            # 16 studio-grade SVG game cover banners (400x180)
├── styles/
│   └── main.css                # CSS variables, responsive layouts, animations & board styles
└── js/
    ├── storage.js              # Schema V4 state manager, V3->V4 migration, XP, Badges, Daily, Backup
    ├── sound.js                # Synthesized WebAudio SFX + ambient synth music
    ├── icons.js                # 12 illustrated SVG avatars & medallion badge icons
    ├── guides.js               # Rules, 3-step tutorials, 5-level Chapter Titles & 800-level validator
    ├── app.js                  # Multi-view controller, photo upload, modals, HUD & immersive viewport engine
    └── games/                  # 16 independent modules implementing ArcadeGames contract
```

---

## All 16 Games & Mechanics

1. **Block Drop** (`block-drop.js`) — Tetrominoes with ghost preview, Hold/Next queue, hard drop, wall kicks & starter obstacle tiers.
2. **Sudoku Vault** (`sudoku-vault.js`) — Guaranteed unique-solution `4×4` → `6×6` → `9×9` grids with pencil notes, conflict radar & smart hints.
3. **Brick Breaker** (`brick-breaker.js`) — HiDPI 60fps paddle smasher, 5 formations, armored bricks & `WIDE` / `MULTI`-ball / `+1♥` power-ups.
4. **Snake Classic** (`snake-arcade.js`) — HiDPI Canvas, 2-move buffer, touch swipe steering, bonus **Golden Orbs** (`+2`) & 6 barrier presets.
5. **2048 Merge** (`merge-numbers.js`) — 4×4 tile merging (targets `64` → `2048` → `4096`), Undo Move & touch swipe controls.
6. **Minesweeper** (`minesweeper.js`) — Safe-first-click `6×6` to `10×10` grids, Flag Mode & **Chord Reveal**.
7. **Flappy Dodge** (`flappy-dodge.js`) — HiDPI 60fps runner with reachability-bounded gates & Expert oscillating gates.
8. **Asteroid Dodge** (`space-blitz.js`) — Auto-fire starfighter vs incoming meteor waves & multi-hit Crimson Boss boulders.
9. **Word Vault** (`word-guess.js`) — 50 curated words, 6-segment SVG security gauge, Reveal Hint & QWERTY pad.
10. **Card Matching** (`card-match.js`) — 3–15 pairs, opening auto-preview curve, move budget tiers & 1s Quick Peek.
11. **Tile Slider** (`sliding-puzzle.js`) — Solvable `3×3` to `5×5` boards with swipe gestures, multi-tile slides & Manhattan **Next Tile Hint**.
12. **Code Breaker** (`code-breaker.js`) — Unique (Lv 1–14) & repeat-color (Lv 15–50) ciphers, keyboard `1–6` support & code reveal on fail.
13. **Pattern Memory** (`pattern-memory.js`) — 4-pad → 6-pad musical sequence recall (`3` → `12` rounds), pause-safe playback & keys `1–6`.
14. **Whack-a-Goblin** (`whack-goblin.js`) — Reflex burrows (`+1` goblin, `+3` king, `-2` bomb), 3-hit combos & pause-frozen spawns.
15. **Math Sprint** (`math-sprint.js`) — 4-tier speed math (`+`, `−`, `×`, `÷`, missing-operand & multi-step) with keys `1–4` & 60fps fuse.
16. **Tic-Tac-Toe Tactical** (`tactical-grid.js`) — Progressive AI opponent scaling from `3×3` Minimax to `4×4` Connect-4 tactical grids.

---

## Launch Instructions

1. **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
2. **Direct Browser:** Run `start .\index.html` from this folder.
3. **Python Local Server:**
   ```powershell
   cd "c:\Projects\VS Code Project's\Mini Games Hub"
   python -m http.server 0 --bind 127.0.0.1
   ```
