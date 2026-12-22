# ARCADE — 14 Offline Games · 700 Progressive Levels

Browser gaming platform built with **Vanilla HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, Web Audio API, SVG assets, and `localStorage`** — keeping the **ARCADE** name, crimson accent theme, and controller logo intact.

## Live Preview

Play live on GitHub Pages: https://rootsyntax-dev.github.io/Mini-Games-Hub/

---

## Core V4.0, V3.1 & V2.0 Features

- **Home Dashboard & Game Library:** Welcome hero with Player Level & XP meter, Continue Playing resume card, deterministic **Daily Challenge** (+120 XP & streak tracking), Game of the Day, Recently Played, pinned Achievements, debounced search, category & favorites filters, sorting (`Featured`, `Recently Played`, `Highest Progress`, `Difficulty`), Grid/List toggle, and **Practice Mode**.
- **Rules & Interactive First-Time Tutorials (V4.0):** Structured **How to Play** modal (Objective, Steps, Controls, Winning/Failure conditions) and lightweight 3-step **Interactive Tutorial** overlay shown once per game (toggleable/replayable anytime in Settings or the `More` menu).
- **14 Individually Upgraded Games & 700 Balanced Levels (V4.0):** Beginner → Intermediate → Advanced → Expert progression across all 700 stages, including opening preview flashes & move limits (Card Match), Manhattan optimal move hints (Tile Slider), 5/6-pad modes & pause-safe playback (Pattern Memory), circuit move budgets (Lights Out), unique vs repeat color modes (Code Breaker), bonus golden orbs & barriers (Snake Classic), 3-hit combos & pause-frozen critters (Whack-a-Goblin), brick formations & 2-hit armored bricks (Brick Breaker), smooth gate-step caps & Expert oscillating gates (Flappy Dodge), and 4-tier algebra equations (Math Sprint).
- **Professional Profile, Achievements & 6-Category Settings (V4.0):** Profile Identity card (`createdAt`, XP progress bar, mastered games, best streak), real-time per-game stats (`sessions`, `win rate`, `personal best`, `highest unlocked`), Recent Activity feed, live achievement unlock progress meters, and structured Settings (`Profile`, `Audio` with Master/SFX/Music sliders, `Gameplay & Tutorials`, `Accessibility`, `Data Management`, and safe `Reset Options`).
- **Unified Gameplay HUD & Completion Modals (V4.0 / V3.1):** Primary `[Pause/Resume] [Try Again]` actions paired cleanly with `[⋮ More]` (`Rules & How to Play`, `Interactive Tutorial`, `All Stages 1–50`, `SFX`, `Reset Game to Lv 1`); Victory/Failure modals display stage status, 1–3★ rating, anti-duplicate XP rewards, elapsed time, and clean `[Next Stage]`, `[Replay]`, `[Exit]` actions. Compact screens (`<= 900px` or landscape `<= 540px`) enter `body.is-playing` immersive mode dynamically sizing boards & HiDPI canvases across `320px`–`1920px`.

---

## Architecture

```text
Mini Games Hub/
├── index.html                  # Single-page shell (Home, Library, Badges, Progress, Settings, Play HUD)
├── README.md                   # Documentation & launch guide
├── assets/
│   ├── favicon.svg             # Browser tab ARCADE logo
│   └── covers/*.svg            # 14 game cover illustrations
├── styles/
│   └── main.css                # CSS variables, responsive layouts, animations & board styles
└── js/
    ├── storage.js              # Schema V4 state manager, V3->V4 migration, XP, Badges, Daily, Backup
    ├── sound.js                # Synthesized WebAudio SFX + ambient synth music
    ├── icons.js                # Built-in SVG avatars & achievement icons
    ├── guides.js               # Structured Rules, interactive 3-step tutorials & 700-level validator
    ├── app.js                  # Multi-view controller, debounced search, Rules/Tutorial/Pause/Result modals
    └── games/                  # 14 independent modules implementing ArcadeGames contract
```

- **Audio Graph (`js/sound.js`):** Dedicated `masterNode` → `sfxGain` / `musicGain` routing with `applyVolumes()`, `setPaused(isPaused)` gain muting, and `syncMusicState()`.
- Every game module registers via `window.ArcadeGames.push({ id, title, category, group, cover, summary, levels, mount })` and returns `{ restart, pause?, resume?, unmount }` cleanly.

---

## Storage Migration (`V3` → `V4`) & Backups

- Current storage key: **`arcade_vault_state_v4`**.
- **Automatic V3 Migration:** On first load without V4 data, `js/storage.js` inspects `arcade_vault_state_v3` (and `v2`), migrates all `completedLevels`, `nextLevel`, `bestByLevel`, `favorites`, `history`, `soundEnabled`, and `lastPlayedGameId` intact, and awards baseline retroactive XP & achievements cleanly without data loss.
- **Backup & Restore:** Use **Progress → Export Save** or **Settings → Export Full Backup (.json)** to download a portable JSON file. Import via **Settings → Import Backup (.json)** with strict schema validation and confirmation before replacing active data.

---

## All 14 Games & Mechanics

1. **Card Matching** (`card-match.js`) — 3–15 pairs, opening auto-preview curve, move budget tiers, streak multiplier & 1s Quick Peek.
2. **Merge Numbers** (`merge-numbers.js`) — 4×4 tile merging (targets `64` → `2048`), milestone starter bonus tiles, Undo Move, swipe & D-pad.
3. **Tile Slider** (`sliding-puzzle.js`) — Solvable 3×3 to 5×5 boards with multi-tile clicks & Manhattan-optimal **Next Tile Hint**.
4. **Pattern Memory** (`pattern-memory.js`) — 4-pad → 6-pad musical sequence recall (`3` → `12` rounds), pause-safe playback & keys `1–6`.
5. **Minesweeper** (`minesweeper.js`) — Safe-first-click 6×6 to 10×10 grids, Flag Mode & **Chord Reveal**.
6. **Circuit Lights Out** (`lights-out.js`) — Deterministic 3×3 to 5×5 toggle circuits, move budget tiers, Undo & Optimal Hint.
7. **Code Breaker** (`code-breaker.js`) — Unique (Lv 1–14) & repeat-color (Lv 15–50) ciphers, keyboard `1–6` support & code reveal on fail.
8. **Snake Classic** (`snake-arcade.js`) — HiDPI Canvas, 2-move buffer, bonus **Golden Orbs** (`+2`), particles & 6 barrier presets.
9. **Whack-a-Goblin** (`whack-goblin.js`) — Reflex burrows (`+1` goblin, `+3` king, `-2` bomb), 3-hit combos & pause-frozen spawns.
10. **Color Trap** (`reaction-trap.js`) — Stroop ink-vs-word challenge, anti-repeat cards, 60fps `rAF` timer & double-tap guard.
11. **Brick Breaker** (`brick-breaker.js`) — HiDPI 60fps paddle smasher, 5 brick formations, 2-hit armored bricks & anti-stall bounces.
12. **Flappy Dodge** (`flappy-dodge.js`) — HiDPI 60fps runner with reachability-bounded gates & Expert oscillating gates.
13. **Word Vault** (`word-guess.js`) — 50 curated words, 6-segment SVG security gauge, Reveal 1 Letter & QWERTY keys.
14. **Math Sprint** (`math-sprint.js`) — 4-tier speed math (`+`, `−`, `×`, `÷`, missing-operand & multi-step) with keys `1–4` & 60fps fuse.

---

## Launch Instructions

1. **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
2. **Direct Browser:** Run `start .\index.html` from this folder.
3. **Python Local Server (unblocked ephemeral port):**
   ```powershell
   cd "c:\Projects\VS Code Project's\Mini Games Hub"
   python -m http.server 0 --bind 127.0.0.1
   ```

---

## Verified Responsive & Gameplay QA Scope

- **Static & 700-Level Lifecycle Suite:** `node --check` passed on all 19 scripts (`js/*.js`, `js/games/*.js`); `ArcadeGuides.validateAllLevels()` verified all 700 level configs; Node VM integration harness verified all 14 games × 50 levels (`700` levels) mount/pause/resume/restart/unmount with zero leaked timers, `requestAnimationFrame` loops, or window listeners.
- **Headless Chromium Responsive Emulation:** Tested all **14 games** (including high-density **Level 45** boards and live `portrait ↔ landscape` orientation switching) across **17 viewports** (`320×568`, `360×740`, `375×667`, `390×844`, `414×896`, `430×932`, `480×800`, `600×900`, `768×1024`, `820×1180`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`, `568×320`, `667×375`, `844×390`) with **0 horizontal overflow**, **0 console errors**, and verified Tutorial Skip/Dismiss, More Menu, Structured Rules Modal, Pause/Resume, Try Again, Exit, and primary board interactions.
