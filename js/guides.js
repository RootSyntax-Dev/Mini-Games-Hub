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
    "block-drop": {
      objective: "Stack and clear falling tetrominoes to reach the target line count.",
      howTo: [
        "Slide left/right to position falling shapes and rotate them cleanly into gaps.",
        "Use Hard Drop (Space or Up/Drop button) to slam shapes immediately along the ghost guide.",
        "Press C or tap Hold to stash a piece for later rescue; clear multiple lines at once for bonus points!",
      ],
      controls: "Arrow/WASD keys · Space Hard Drop · C Hold · Touch Drag/Tap & On-Screen Pills.",
      scoring: "Clear the stage's target lines cleanly for up to 3★.",
      failCondition: "Stacking blocks past the top line of the well ends the run.",
      tutorial: [
        { title: "Follow the Ghost Guide", text: "The dashed outline at the bottom shows exactly where your piece will lock." },
        { title: "Hold for Emergencies", text: "Stash an awkward piece with Hold (C) and swap back whenever you need a fit." },
        { title: "Clear Complete Rows", text: "Fill all 10 horizontal cells to erase a line and reach the stage goal!" },
      ],
    },
    "sudoku-vault": {
      objective: "Fill every row, column, and box with unique digits 1 through N.",
      howTo: [
        "Tap any open cell, then tap a digit on the number pad (or type 1–9 on keyboard).",
        "Toggle ✏️ Notes Mode to jot candidate numbers inside uncertain cells.",
        "Stages scale smoothly from 4×4 mini grids up to classic 9×9 vaults.",
      ],
      controls: "Tap cells & digits · Arrow keys move · 1–9 enter · N toggles Notes.",
      scoring: "Complete every open cell with zero conflicts and zero hints for 3★.",
      failCondition: "Conflict highlights warn immediately — resolve all duplicates to complete!",
      tutorial: [
        { title: "Unique Per Line & Box", text: "No digit can repeat in the same row, column, or thick-bordered sub-box." },
        { title: "Toggle Pencil Notes", text: "Turn on Notes Mode to track possible digits before locking your final pick." },
        { title: "Smart Conflict Radar", text: "Red cells flag clashes right away, or tap 💡 Hint if you get stuck." },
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
    "space-blitz": {
      objective: "Pilot your starfighter, blast incoming meteor waves, and survive to hit the score target.",
      howTo: [
        "Drag anywhere across the starfield or use Arrow/WASD keys to steer Left and Right cleanly.",
        "Auto-fire plasma bolts shatter incoming meteors — watch for multi-hit Crimson Boss rocks!",
        "Avoid letting meteors slam into your ship hull while defending your 3 shields.",
      ],
      controls: "Touch drag / Mouse move / Arrow keys / A & D.",
      scoring: "Reach the target wave destruction score with all 3 hull shields intact for 3★.",
      failCondition: "Losing all 3 hull shields from meteor impacts ends the mission.",
      tutorial: [
        { title: "Auto-Fire Plasma", text: "Your fighter fires continuously — focus on dodging and lining up shots!" },
        { title: "Crack Heavy Meteors", text: "Armored and Boss rocks display HP pips — weave side-to-side while chipping them down." },
        { title: "Protect All 3 Hulls", text: "Finish the target kill score with full shields to lock in 3 stars." },
      ],
    },
    "tactical-grid": {
      objective: "Outsmart the AI across Best-of-3, Best-of-5, and 4x4/5x5 Blocked Tactical Arenas.",
      howTo: [
        "Tap any open cell to place your Crimson X mark.",
        "Lv 1–15 play Best of 3 on 3×3; Lv 16–30 Best of 5 on 3×3; Lv 31–40 Best of 5 on 4×4; Lv 41–50 Best of 5 on 5×5 with blocked cells (Connect-4).",
        "Block the AI's Cyan O traps and strike full lines to capture the series!",
      ],
      controls: "Tap/Click open cells directly.",
      scoring: "Capture the required round wins ahead of the AI for 3★.",
      failCondition: "Letting the AI reach the target round wins first loses the series.",
      tutorial: [
        { title: "Best-of-Series Format", text: "Win the target number of tactical rounds to clear each stage!" },
        { title: "Watch for AI Forks", text: "Higher stages sharpen minimax & fork-blocking tactics — defend open lines early." },
        { title: "4x4 & 5x5 Arenas", text: "Stages 31–50 expand to 4-in-a-row grids with blocked sector barriers on Lv 41+." },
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
    "neon-pong": {
      objective: "Outscore the AI paddle in high-speed neon rallies.",
      howTo: ["Move your crimson paddle via drag, mouse, or Arrow/AD keys.", "Hit near paddle edges for sharp spin shots."],
      controls: "Touch drag / Mouse / Arrow keys / A & D.",
      scoring: "Win 3★ by shutting out the AI.",
      failCondition: "AI reaches the target point goal first.",
      tutorial: [{ title: "Move & Deflect", text: "Slide left/right to intercept incoming energy balls." }, { title: "Edge Spin", text: "Clip the ball with your paddle edge for sharp angles." }, { title: "Reach Goal Points", text: "Score the required goals before the AI!" }],
    },
    "bubble-shooter": {
      objective: "Match 3+ same-color plasma bubbles before clusters drop too low.",
      howTo: ["Aim canon by moving/tapping or Arrow keys, then tap/Space to fire.", "Floating orphan bubbles automatically drop cleanly!"],
      controls: "Pointer aim & tap / Arrow keys & Space.",
      scoring: "Hit target pop count quickly.",
      failCondition: "Any bubble crossing the danger line ends the run.",
      tutorial: [{ title: "Bank Off Walls", text: "Bounce shots off side walls to reach tucked clusters." }, { title: "Cut Anchors", text: "Pop high clusters so dangling bubbles fall for bonus credit!" }, { title: "Watch the Ceiling", text: "The ceiling descends every few shots." }],
    },
    "alien-swarm": {
      objective: "Protect bunker shields and blast every descending alien.",
      howTo: ["Steer left/right with drag or Arrow/AD keys while plasma auto-fires.", "Use green bunkers to block enemy fire."],
      controls: "Touch drag / Mouse / Arrow keys / A & D.",
      scoring: "Eliminate the swarm with full shields for 3★.",
      failCondition: "Losing all 3 shields or letting aliens reach bottom fails.",
      tutorial: [{ title: "Auto-Fire Cannon", text: "Focus on dodging shots and picking off outer columns." }, { title: "Bunker Cover", text: "Green bunkers absorb enemy fire — watch their color." }, { title: "Clear the Swarm", text: "Destroy every alien invader before they breach." }],
    },
    "stack-tower": {
      objective: "Time taps cleanly to stack moving blocks to target height.",
      howTo: ["Tap or press Space when the moving layer aligns with the base.", "Any overhanging trim falls off, shrinking your landing pad!"],
      controls: "Tap canvas / Space / Enter.",
      scoring: "Reach target floors with frequent perfect alignments for 3★.",
      failCondition: "Missing the tower top completely ends the stack.",
      tutorial: [{ title: "Drop on Rhythm", text: "Tap cleanly when the moving slab covers the stack." }, { title: "Perfect Locks", text: "Tight alignments keep full block width intact!" }, { title: "Reach Target Height", text: "Build up to the floor objective cleanly." }],
    },
    "blade-slicer": {
      objective: "Swipe across flying plasma orbs while avoiding crimson bombs.",
      howTo: ["Drag across the arena to slice flying orbs (+1, Gold +2).", "Never slice crimson bombs marked ✕!"],
      controls: "Touch / Mouse swipe drag.",
      scoring: "Reach the target slices with all 3 lives intact for 3★.",
      failCondition: "Slicing 3 bombs ends the run.",
      tutorial: [{ title: "Continuous Swipe", text: "Hold and sweep smoothly across multiple orbs in one stroke." }, { title: "Dodge Bombs", text: "Pause your stroke around red ✕ bombs." }, { title: "Chase Gold Orbs", text: "Smaller golden orbs count +2 toward your target!" }],
    },
    "lane-dash": {
      objective: "Switch lanes cleanly to collect green energy cells and dodge roadblocks.",
      howTo: ["Swipe left/right, tap sides, or press Arrow/AD to change lanes.", "Grab green energy cells while avoiding crimson barriers."],
      controls: "Swipe / Tap side / Arrow keys / A & D.",
      scoring: "Collect all energy cells with 3 shields left for 3★.",
      failCondition: "Crashing 3 times depletes shields.",
      tutorial: [{ title: "3-Lane Highway", text: "Switch cleanly between Left, Center, and Right lanes." }, { title: "Collect Green Cells", text: "Hit energy orbs to fill the stage target." }, { title: "Protect Shields", text: "Dodge red barrier cones." }],
    },
    "helix-drop": {
      objective: "Rotate tower platforms so the bouncing ball drops through safe gaps.",
      howTo: ["Drag left/right or press Arrow/AD keys to spin the helix rings.", "Avoid landing on crimson hazard wedges!"],
      controls: "Touch drag / Arrow keys / A & D.",
      scoring: "Drop past target floors cleanly for 3★.",
      failCondition: "Touching any red wedge ends the descent.",
      tutorial: [{ title: "Spin the Gaps", text: "Line open gaps right under the bouncing ball." }, { title: "Smash Combos", text: "Fall through 2+ gaps uninterrupted to smash the next platform!" }, { title: "Dodge Crimson", text: "Never bounce onto red hazard segments." }],
    },
    "cyber-pinball": {
      objective: "Keep the silver pinball alive using dual flippers to hit bumpers and targets.",
      howTo: ["Tap left/right half of table (or press A/D / Left/Right) to fire flippers.", "Hit bumpers (+50) and clear all 3 green drop targets (+150/200 bonus)."],
      controls: "Tap Left/Right half / Arrow keys / A & D.",
      scoring: "Reach the target score before losing 3 balls.",
      failCondition: "Draining all 3 pinballs past the flippers ends the run.",
      tutorial: [{ title: "Dual Flippers", text: "Left controls fire the crimson flipper; Right controls fire cyan." }, { title: "Hit Bumpers", text: "Bouncing inside the 3 bumpers racks up fast points." }, { title: "Drop Targets", text: "Hit all 3 top green targets to trigger a +200 sweep bonus!" }],
    },
    "nonogram-grid": {
      objective: "Decode row and column clue sequences to fill the hidden matrix.",
      howTo: ["Each number indicates consecutive filled squares in that line.", "Switch between ■ Fill and × Blank markers anytime."],
      controls: "Tap cell · Right-click or × mode marks blanks.",
      scoring: "Satisfy every row and column clue cleanly.",
      failCondition: "Unlimited tries — experiment freely!",
      tutorial: [{ title: "Read Clues", text: "'2 1' means a group of 2 filled cells, a gap, then 1 filled cell." }, { title: "Mark Blanks", text: "Use × Mark Blank to rule out empty cells." }, { title: "Complete Matrix", text: "Match every row & column clue to clear." }],
    },
    "pipe-flow": {
      objective: "Rotate conduit pieces to route energy from the crimson Source to the Core.",
      howTo: ["Tap any interior pipe tile to rotate it 90 degrees.", "Energized pipes glow cyan once connected to Source."],
      controls: "Tap/Click pipe squares.",
      scoring: "Connect the Reactor Core within Par turns for 3★.",
      failCondition: "Unlimited turns!",
      tutorial: [{ title: "Trace from Top-Left", text: "Follow the crimson Source outward as pipes light cyan." }, { title: "Rotate 90°", text: "Tap any elbow or straight pipe to spin it." }, { title: "Power the Core", text: "Reach bottom-right Reactor Core to win!" }],
    },
    "sokoban-push": {
      objective: "Push all reactor crates onto glowing floor target pads.",
      howTo: ["Swipe, press Arrows/WASD, or tap adjacent squares to walk and push.", "Use Undo Move if a crate gets wedged in a corner."],
      controls: "Arrow keys / WASD / Swipe / Tap adjacent.",
      scoring: "Place all crates efficiently for 3★.",
      failCondition: "Use Undo or Try Again if crates lock in a corner.",
      tutorial: [{ title: "Push, Never Pull", text: "Crates move forward when pushed from behind." }, { title: "Avoid Corners", text: "Keep crates off outer wall corners unless a target pad sits there." }, { title: "Undo Anytime", text: "Tap ↶ Undo Move cleanly if you trap a crate." }],
    },
    "water-sort": {
      objective: "Sort all glowing liquids until every filled tube holds 4 matching units.",
      howTo: ["Tap a source tube, then tap a matching-top or empty target tube.", "Use Undo Pour to step backward cleanly."],
      controls: "Tap tubes directly.",
      scoring: "Minimize pours for 3★.",
      failCondition: "Restart or Undo anytime if tubes lock.",
      tutorial: [{ title: "Pour Matching Tops", text: "Liquid only pours onto an identical top color or an empty tube." }, { title: "Free Empty Tubes", text: "Always keep at least one empty buffer tube open." }, { title: "Complete All Colors", text: "Fill each color tube with 4 matching units!" }],
    },
    "laser-mirror": {
      objective: "Rotate 45-degree mirrors so the laser strikes every green crystal.",
      howTo: ["Tap any mirror cell to toggle between ╱ and ╲ angles.", "Watch the crimson laser trace live across the grid."],
      controls: "Tap mirror cells.",
      scoring: "Light all crystal targets cleanly for 3★.",
      failCondition: "Unlimited rotations!",
      tutorial: [{ title: "Check Beam Path", text: "The crimson emitter fires rightward from top-left." }, { title: "Flip 45° Prisms", text: "Tap a mirror to flip its bounce direction 90 degrees." }, { title: "Hit All Crystals", text: "Light up every diamond crystal target to clear!" }],
    },
    "unblock-exit": {
      objective: "Slide vehicles inside the 6x6 grid to free the crimson car through EXIT.",
      howTo: ["Tap any car to select it, then tap an open lane square ahead/behind it (or use -1/+1 buttons).", "Clear blocking trucks vertically so the red car reaches the right edge."],
      controls: "Tap vehicle & destination cell · -1 / +1 buttons.",
      scoring: "Escape in minimal moves for 3★.",
      failCondition: "Unlimited moves!",
      tutorial: [{ title: "Horizontal vs Vertical", text: "Vehicles only slide along their long axis." }, { title: "Tap Vehicle then Space", text: "Select any car and tap ahead/behind to glide it." }, { title: "Reach Right Gate", text: "Slide the crimson car all the way right!" }],
    },
    "hexa-fit": {
      objective: "Place all colored polyomino blocks to fill the board completely.",
      howTo: ["Select a piece below, then tap an empty origin square to place it.", "Tap any placed piece to pick it back up."],
      controls: "Tap piece chip · Tap board cell.",
      scoring: "Fill 100% of squares cleanly.",
      failCondition: "Tap placed blocks anytime to rearrange.",
      tutorial: [{ title: "Pick Piece Below", text: "Chips show each block's size (e.g. 3u) and color." }, { title: "Anchor Top-Left", text: "Tap an empty board square to drop the active block." }, { title: "Rearrange Freely", text: "Tap any placed block to return it to the tray." }],
    },
    "island-bridges": {
      objective: "Connect numbered islands with single or double orthogonal bridges.",
      howTo: ["Tap one island then an aligned neighbor to cycle 0 → 1 → 2 → 0 bridges.", "Numbers show how many total bridges must attach to that island."],
      controls: "Tap island pairs.",
      scoring: "Satisfy every island count cleanly.",
      failCondition: "Unlimited edits!",
      tutorial: [{ title: "Select Pair", text: "Tap one island circle, then tap its horizontal or vertical neighbor." }, { title: "Single or Double", text: "Each tap cycles 1 bridge, 2 bridges, then removes them." }, { title: "Match All Counts", text: "Green circles mean that island's exact count is met!" }],
    },
    "reversi-flip": {
      objective: "Outflank AI discs on the 8x8 board to finish with more crimson discs.",
      howTo: ["Tap any highlighted dot to place a disc trapping cyan discs between yours.", "Trapped lines flip to crimson across all 8 directions."],
      controls: "Tap valid highlighted squares.",
      scoring: "Win by ≥16 discs for 3★.",
      failCondition: "AI finishing with more discs loses the match.",
      tutorial: [{ title: "Trap Between Discs", text: "Every legal move must sandwich at least one cyan disc." }, { title: "Guard Corners", text: "Corners can never be flipped back — seize them first!" }, { title: "Majority Wins", text: "Hold more crimson discs when all moves end." }],
    },
    "checkers-pro": {
      objective: "Capture all AI checkers diagonally or force zero legal moves.",
      howTo: ["Tap a crimson checker, then tap a highlighted diagonal destination.", "Reach the top rank to crown a King (★) with backward movement!"],
      controls: "Tap piece & highlighted square.",
      scoring: "Sweep the AI cleanly for 3★.",
      failCondition: "Losing all checkers ends the match.",
      tutorial: [{ title: "Mandatory Jumps", text: "When a diagonal capture is available, you must take it!" }, { title: "Crown Kings", text: "Reach row 1 to earn ★ Kings that move both forward and back." }, { title: "Control Center", text: "Keep back-row guards until needed." }],
    },
    "chess-mate": {
      objective: "Deliver Checkmate in 1 move for White on authentic 8x8 boards.",
      howTo: ["Tap a White piece, then tap the square delivering unavoidable checkmate.", "Use 💡 Hint if you want to spotlight the winning piece."],
      controls: "Tap White piece & destination square.",
      scoring: "Solve on first attempt for 3★.",
      failCondition: "Wrong attempts warn cleanly so you can retry immediately.",
      tutorial: [{ title: "Spot the Black King", text: "Inspect every escape square around the Black King." }, { title: "Find the Force Move", text: "Pick the White Queen, Rook, Bishop, or Knight to seal all exits!" }, { title: "Use Hints Wisely", text: "Stuck? Tap 💡 Hint to reveal the winning tactical motif." }],
    },
    "naval-radar": {
      objective: "Sink the entire hidden fleet before running out of torpedoes.",
      howTo: ["Tap radar squares to fire torpedoes (💥 = Hit, • = Miss).", "Follow hits orthogonally to sink full ship lengths."],
      controls: "Tap radar grid squares.",
      scoring: "Clear the fleet efficiently for 3★.",
      failCondition: "Spending all torpedoes before sinking every ship fails.",
      tutorial: [{ title: "Checkerboard Search", text: "Fire in spaced gaps first — every ship is at least 2 cells long!" }, { title: "Chase Hits", text: "When you score a 💥 Hit, target adjacent squares to finish the ship." }, { title: "Watch Torpedo Count", text: "Each miss burns ammo." }],
    },
    "dots-boxes": {
      objective: "Draw connecting lines to close territory boxes and outscore the AI.",
      howTo: ["Tap between adjacent dots to claim a crimson edge.", "Closing the 4th side of any box scores +1 and grants an instant Bonus Turn!"],
      controls: "Tap dashed gap lines between dots.",
      scoring: "Finish with more claimed boxes than AI.",
      failCondition: "AI claiming more boxes loses.",
      tutorial: [{ title: "Claim 4th Edge", text: "Look for 3-sided boxes to capture them and earn an extra turn!" }, { title: "Avoid Freebies", text: "Don't draw the 3rd edge on a box if AI can immediately close it." }, { title: "Chain Combos", text: "Chain multiple captures in a single turn!" }],
    },
    "word-search": {
      objective: "Find every hidden theme word inside the letter matrix.",
      howTo: ["Tap the first letter of a word, then tap its last letter (horizontal, vertical, or diagonal).", "Found words glow green cleanly across the board."],
      controls: "Tap Start letter & End letter.",
      scoring: "Locate all hidden words.",
      failCondition: "Unlimited tries!",
      tutorial: [{ title: "Check Word List", text: "Words shown in the top bar sit horizontally, vertically, or diagonally." }, { title: "Two-Tap Select", text: "Tap the first letter, then tap the final letter to claim it!" }, { title: "Clear All Chips", text: "Find every listed word to clear the stage." }],
    },
    "word-rescue": {
      objective: "Reveal the secret themed cipher word letter by letter.",
      howTo: ["Tap keys on the A–Z keyboard or type on your keyboard.", "Each wrong guess damages one shield segment."],
      controls: "On-screen A–Z keys or Physical keyboard.",
      scoring: "Solve with ≤1 miss for 3★.",
      failCondition: "Breaking all shields ends the rescue.",
      tutorial: [{ title: "Check Theme Clue", text: "Use the top category clue + first revealed letter to narrow guesses." }, { title: "Start with Vowels", text: "Try common vowels (E, A, O, I) and frequent consonants early." }, { title: "Protect Shields", text: "Every wrong letter breaks one shield." }],
    },
    "chimp-memory": {
      objective: "Memorize scattered number spots 1–N and tap them in ascending order.",
      howTo: ["Scan where 1 through N sit before tapping 1.", "Once you tap 1, the rest hide behind blank squares — tap 2, 3, ... by memory!"],
      controls: "Tap grid tiles directly.",
      scoring: "Clear all rounds cleanly for 3★.",
      failCondition: "Tapping any out-of-order square ends the run.",
      tutorial: [{ title: "Take Your Time Before 1", text: "Numbers stay visible until you tap #1 — snapshot the whole layout!" }, { title: "Trace Path #2→N", text: "Trace the sequence visually with your eyes before starting." }, { title: "Clear Multi-Rounds", text: "Complete all target rounds to finish the stage." }],
    },
    "target-reflex": {
      objective: "Snap-click shrinking precision targets before they vanish.",
      howTo: ["Tap inside the outer cyan ring before the crimson core decays.", "Don't let 3 targets expire."],
      controls: "Tap / Click targets directly.",
      scoring: "Hit all targets with full 3 lives for 3★.",
      failCondition: "Letting 3 targets decay loses all lives.",
      tutorial: [{ title: "Fast Reaction", text: "Click inside the ring while it shrinks — earlier hits feel effortless." }, { title: "Watch Multi-Spawns", text: "Up to 3 targets can shrink simultaneously!" }, { title: "Protect 3 Lives", text: "Complete the hit goal cleanly." }],
    },
  };

  function validateAllLevels(gamesList) {
    const issues = [];
    const list = gamesList || global.ArcadeGames || [];
    if (list.length !== 40) {
      issues.push(`Expected 40 games, found ${list.length}`);
    }
    const seenIds = new Set();
    const seenTitles = new Set();
    list.forEach((g) => {
      if (seenIds.has(g.id)) issues.push(`Duplicate game id: ${g.id}`);
      seenIds.add(g.id);
      if (seenTitles.has(g.title)) issues.push(`Duplicate game title: ${g.title}`);
      seenTitles.add(g.title);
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
        if (g.id === "block-drop" && (!lv.goalLines || lv.goalLines < 1 || lv.junkRows > 8)) {
          issues.push(`block-drop Lv ${lv.level}: invalid line/junk config`);
        }
        if (g.id === "sudoku-vault" && (![4, 6, 9].includes(lv.size) || lv.empties >= lv.size * lv.size)) {
          issues.push(`sudoku-vault Lv ${lv.level}: invalid grid size or empty target`);
        }
        if (g.id === "space-blitz" && (!lv.goal || lv.goal < 5 || lv.meteorSpeed <= 0)) {
          issues.push(`space-blitz Lv ${lv.level}: invalid meteor goal or speed`);
        }
        if (g.id === "tactical-grid" && (![3, 4, 5].includes(lv.size) || lv.targetWins < 2)) {
          issues.push(`tactical-grid Lv ${lv.level}: invalid board size or targetWins`);
        }
        if (g.id === "card-match" && lv.maxMoves && lv.maxMoves < lv.pairs) {
          issues.push(`card-match Lv ${lv.level}: impossible move cap`);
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
        if (g.id === "whack-goblin" && lv.goal > Math.floor((lv.timeSec * 1000) / lv.spawnMs) * (lv.simultaneous || 1) * 2) {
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

  const CHAPTER_TITLES = [
    "Warm-Up Circuit",
    "Neon Reflexes",
    "Tactical Core",
    "Signal Surge",
    "Cipher Matrix",
    "Velocity Shift",
    "Hyper Grid",
    "Quantum Lock",
    "Apex Protocol",
    "Grand Finale",
  ];

  function getChapterInfo(levelNum) {
    const lv = Math.max(1, Math.min(50, Number(levelNum) || 1));
    const chapter = Math.ceil(lv / 5);
    const startLv = (chapter - 1) * 5 + 1;
    const endLv = Math.min(50, chapter * 5);
    return {
      chapter,
      title: `Chapter ${chapter}: ${CHAPTER_TITLES[chapter - 1] || "Arcade Sector"}`,
      startLv,
      endLv,
      isMilestone: lv % 5 === 0,
    };
  }

  global.ArcadeGuides = {
    GUIDES,
    getGuide: (gameId) => GUIDES[gameId] || null,
    getChapterInfo,
    validateAllLevels,
  };
})(window);
