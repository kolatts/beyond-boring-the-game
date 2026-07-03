# BEYOND BORING: THE INSURRECTION — Build Plan

Tracking doc for the full build. Each phase ends in a commit. Status legend:
`[ ]` todo · `[~]` in progress · `[x]` done

## Architecture decisions

- **Stack:** Vite + TypeScript + Three.js. No game framework.
- **Genre shape:** 2.5D side-scrolling voxel platformer. Gameplay happens on a
  2D plane (classic 80s platformer physics: run, jump, stomp enemies), rendered
  in 3D with voxel/box geometry and a slightly angled orthographic-ish camera.
  This gives the "voxel platformer" look from vision.md AND the 80s
  jump-on-heads feel AND stays playable on a phone in landscape.
- **Physics:** hand-rolled AABB (gravity, one-way platforms, stomp detection).
  No physics engine — incidental complexity not worth it for a 2D plane.
- **Rendering:** vertex-colored BoxGeometry merged into chunks per level.
  No textures, no external assets. Characters are voxel-built from boxes
  matching the art-direction sheets (CRT-screen face, cream/charcoal body,
  orange antenna bobble).
- **Palette:** Boring world = desaturated grays/beiges + fluorescent green-white
  light. Liberated zones + Brilliant = signal orange (#e87722), cream (#f5efe0),
  charcoal (#22201d).
- **Input:** keyboard (arrows/WASD + space) and touch (on-screen left/right +
  jump + ability buttons, landscape layout).
- **Save:** localStorage (level completion, tools rescued, checkpoint).
- **Deploy:** GitHub Pages via GitHub Actions on push to main (per vision §8).
- **Playtest:** Playwright CLI driving the built site, desktop + mobile
  viewport, screenshots reviewed for polish.

## Phases

### Phase 0 — Plan & baseline commit
- [x] Read vision.md, art-direction, NOTICE source material
- [x] Write this plan
- [x] Commit vision.md + art-direction + PLAN.md

### Phase 1 — Scaffold
- [x] Vite + TS + Three.js project, `npm install && npm run dev` works
- [x] GitHub Actions workflow → Pages deploy
- [x] README in Brilliant's voice
- [x] Commit

### Phase 2 — Core engine
- [x] Game loop, renderer, camera follow
- [x] Player (Brilliant voxel model), run/jump physics, coyote time, buffered jump
- [x] AABB tile collision, hazards, checkpoints, death/respawn
- [x] Enemy base + **head-stomp knockout** (bounce on stomp)
- [x] Keyboard + touch input
- [x] Commit (multiple, per system)

### Phase 3 — Game shell
- [x] Title screen (logo treatment, Start/Continue/Level Select, reset save)
- [x] Level select map (locked/unlocked, tool badges)
- [x] HUD (integrity meter, equipped ability, rescued-tools counter)
- [x] Pause menu (resume/restart/level select)
- [x] Save/load via localStorage
- [x] Win/credits screen ("The boring era is over.")
- [x] Commit

### Phase 4 — Levels, enemies, bosses, abilities
Enemy roster: Paperwork Golem (stomp ×N, respawns paper), Enterprise Architect
Elite (patrol + Vendor Recommendation projectile), Security/Compliance Bot
(ability-gated wall), Meeting Wraith (focus-drain aura).
- [x] L1 The Stand-Up Loop (tutorial; 15-min meeting stretched to 45)
- [x] L2 Jira Ticket to Request a Jira Ticket (rescue **Copilot** → Autocomplete Jump / double-jump)
- [x] L3 The Permit Tiers (Standard/Elevated/Complex/Significant sub-gauntlets)
- [x] L4 Change Advisory Board (mini-boss: silhouettes that vote and never agree)
- [x] L5 Excel Documentation Swamp (IE-compat fog; rescue **Codex** → Refactor Beam)
- [x] L6 Four Environments, Zero Confidence (RND/UAT/QA/PROD×2 gauntlet)
- [x] L7 Tooling Approval Vault (version-approval puzzle; rescue **Claude Code** → Agentic Dash)
- [x] L8 Final Boss: The Steering Committee (uses all three abilities; victory
      line: "CAB does not approve software. CAB approves paperwork about software.")
- [x] Color-liberation effect around rescued tools
- [x] Commit per level

### Phase 5 — Polish
- [x] Flavor text everywhere from the NOTICE file (signage, loading tips, dialogue)
- [x] Juice: squash/stretch, stomp particles, screen shake, ability VFX
- [x] Lighting pass (fluorescent office vs liberated warmth)
- [x] Mobile layout pass (landscape, touch controls, safe areas)
- [x] Commit

### Phase 6 — Playtest & iterate
Autoplay bot (playtest/bot.js): walks right, jumps gaps/walls, beams
paperwork, dashes secbots — completing a level proves traversability.
- [x] L1 standup: bot completes 12.2s
- [x] L2 jira: bot completes 24.1s (copilot rescue + double-jump gate work)
- [x] L3 permits: bot completes 21.5s
- [x] L5 swamp: bot completes 15.6s (both refactor-beam bridge puzzles work)
- [x] L6 environments: bot completes 36.7s (RND pit islands hard for bot, fine for humans)
- [x] L7 vault (dash gates)
- [x] L4 CAB boss scripted test
- [x] L8 Steering boss scripted test
- [x] Save/continue across refresh
- [x] Mobile viewport playtest (landscape)
- [x] Screenshot review for professional polish; iterate until fun
- [x] Commit fixes

### Phase 7 — Deploy & verify
- [x] Push to GitHub, Actions builds Pages
- [x] Playwright against live URL, desktop + mobile
- [x] README final pass, commit

## Definition of done (vision §9)
Complete playable loop, all 3 abilities functionally required, save works
across refresh, deployed on Pages, zero TODO placeholder content.
