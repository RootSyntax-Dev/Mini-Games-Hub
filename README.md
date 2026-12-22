# ARCADE — 14 Offline Games · 700 Progressive Levels

Browser gaming platform built with **Vanilla HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, Web Audio API, SVG assets, and `localStorage`** — keeping the **ARCADE** name, crimson accent theme, and controller logo intact.

## Live Preview

Play live on GitHub Pages: https://rootsyntax-dev.github.io/Mini-Games-Hub/

---

## Core V3.1, V3.0 & V2.0 Features

- **Mobile Immersive Gameplay Mode (V3.1):** Launching any game on compact screens (`<= 900px` or landscape height `<= 540px`) automatically enters `body.is-playing` immersive mode — hiding the global top navigation bar, profile pill, and extra chrome while preserving the **ARCADE** desktop shell unchanged on large viewports.
- **2-Row Compact Mobile HUD & `More` Menu (V3.1):** Mobile header stacks cleanly into `[← Exit] [Game Title + LV ▾]` + `[Objective]` + evenly balanced HUD pills + `[Pause] [Try Again] [⋮ More]` (`? Rules & Controls`, `All Stages 1–50`, `SFX Toggle`, `Reset to Lv 1`), honoring `100dvh` and `env(safe-area-inset-*)`.
- **Dynamic Viewport-Aware Boards & HiDPI Canvases (V3.1):** Shared `getViewportSize()` + `ResizeObserver` / `orientationchange` layout scaling (`onResize`) dynamically fits all 14 games (including 30-card Card Matching grids, 9×9 Minesweeper, 5×5 Tile Slider, and HiDPI logical-coordinate Canvas arenas for Snake, Brick Breaker, and Flappy Dodge) across portrait phones (`320px+`), landscape mobile (`max-height: 540px` side-by-side controls), tablets, and desktops.

- **Home Dashboard:** Welcome hero with Player Level & XP meter, Continue Playing resume card, deterministic **Daily Challenge** (+120 XP & streak tracking), Game of the Day, Recently Played, and pinned Achievements.
- **Game Library & Explore:** 14 games (50 levels each = **700 total levels**), debounced search, category & favorites filters, sorting (`Featured`, `Recently Played`, `Highest Progress`, `Difficulty`), Grid/List toggle, and **Practice Mode**.
- **Player Profile, XP & Leveling:** Editable player name, 6 built-in SVG avatars, progressive level curve, anti-duplicate XP protection on replays, and level-up notifications.
- **Achievements & Badges:** 12 SVG milestone badges calculated dynamically from real gameplay metrics with up to 3 pinned Home showcase slots.
- **Unified Gameplay & Pause Shell (V3.0):** Consistent HUD with live timer, difficulty band (`Starter` → `Expert`), `? Rules` toggle, unified Pause modal (`ctx.requestPause`) that freezes game simulation and mutes audio cleanly, automatic background-tab pause, confirmation dialogs, **Try Again** (current level), **Reset Lv 1**, and `Enter`/`Esc`/`R` shortcuts.
- **Delta-Time Canvas & Engine Hardening (V3.0):** Frame-rate-independent delta-time physics across **Brick Breaker** and **Flappy Dodge**, safe null-canvas fallbacks, `85ms` flap debounce, unified `paused` input guards across keyboard/pointer games, Code Breaker guess auto-scroll, SVG cover fallbacks, and XSS HTML escaping on rendered profile/history text.
- **Advanced Statistics & History:** Sessions, Win Rate, Avg Stars, Playtime, 7-day CSS activity bar chart, Category Mastery progress bars, and fixed-height scrollable Completed History (`100` stored / `50` shown) with per-game filtering.
- **Audio & Mobile Accessibility (V3.0):** Independent **Master Volume** (`0–100%`) and **SFX Volume** (`0–100%`) sliders alongside **SFX** & **Ambient Synth Music** toggles, Reduced Motion option, `aria-modal` dialogs, keyboard navigation hints, and fluid responsiveness down to `320px` mobile screens with `36px–44px` touch targets.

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
    ├── app.js                  # Multi-view controller, debounced search, Pause/Confirm/Result modals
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

1. **Card Matching** (`card-match.js`) — 3–15 pairs, streak multiplier, 1s Quick Peek.
2. **Merge Numbers** (`merge-numbers.js`) — 4×4 tile merging (targets `64` → `2048`), Undo Move, swipe & D-pad.
3. **Tile Slider** (`sliding-puzzle.js`) — Solvable 3×3 to 5×5 boards with multi-tile row/column clicks.
4. **Pattern Memory** (`pattern-memory.js`) — Musical 4-pad sequence recall (`3` → `12` rounds).
5. **Minesweeper** (`minesweeper.js`) — Safe-first-click 6×6 to 9×9 grids, Flag Mode & **Chord Reveal**.
6. **Circuit Lights Out** (`lights-out.js`) — Deterministic toggle parity grids (`3×3` → `5×5`), Undo & Optimal Hint.
7. **Code Breaker** (`code-breaker.js`) — Mastermind deduction (`3–4` pegs, `4–6` colors) + code reveal on fail.
8. **Snake Classic** (`snake-arcade.js`) — HiDPI Canvas, 2-move input queue, start-on-first-input, particle bursts & barriers.
9. **Whack-a-Goblin** (`whack-goblin.js`) — Reflex burrows (`+1` goblin, `+3` king, `-2` bomb) with floating popups.
10. **Color Trap** (`reaction-trap.js`) — Stroop ink-vs-word challenge, 60fps `rAF` timer & double-tap guard.
11. **Brick Breaker** (`brick-breaker.js`) — HiDPI 60fps paddle smasher, anti-stall angle clamp & brick particles.
12. **Flappy Dodge** (`flappy-dodge.js`) — HiDPI 60fps physics runner dodging moving gates.
13. **Word Vault** (`word-guess.js`) — 50 curated words, 6-segment SVG security gauge, Reveal 1 Letter & QWERTY keys.
14. **Math Sprint** (`math-sprint.js`) — 50 mental math tiers (`+`, `−`, `×`, `÷`), `1–4` keys & 60fps fuse.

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

- **Static & 700-Level Lifecycle Suite:** `node --check` passed on all 18 scripts (`js/*.js`, `js/games/*.js`); Node VM integration harness verified all 14 games × 50 levels (`700` levels) mount/pause/resume/restart/unmount with zero leaked timers, `requestAnimationFrame` loops, or window listeners.
- **Headless Chromium Responsive Emulation:** Tested all **14 games** (including high-density **Level 45** boards and live `portrait ↔ landscape` orientation switching) across **17 viewports** (`320×568`, `360×740`, `375×667`, `390×844`, `414×896`, `430×932`, `480×800`, `600×900`, `768×1024`, `820×1180`, `1024×768`, `1280×800`, `1440×900`, `1920×1080`, `568×320`, `667×375`, `844×390`) with **0 horizontal overflow**, **0 console errors**, and verified Pause/Resume, More Menu, Rules, Try Again, Exit, and primary board interactions.
