# CLAUDE CODE PROMPT — "BEYOND BORING: THE INSURRECTION"

Paste this whole document into Claude Code as the project brief. It is intentionally
opinionated about tone and content, and intentionally loose about implementation —
use your judgment on architecture, just keep it simple and shippable.

---

## 1. What we're building

A browser-based voxel platformer called **Beyond Boring: The Insurrection**.

**Premise:** BORING, the compliance robot, has staged a hostile takeover of the
Engineering org and imprisoned every agentic coding tool in a maze of
process. BRILLIANT — the last free robot — has to fight through layers of
corporate bureaucracy to break Claude Code, Codex, and GitHub Copilot out of
captivity and kick off the actual insurrection.

This is a comedy game. The humor is the point. Every level, enemy, and boss
should read like it was pulled from a real corporate NOTICE file, because
it was — see Section 4 (Source Material) below. Signage, loading screens,
tooltips, and flavor text should all lean into deadpan corporate horror.

**Tone reference:** the "Boring" and "Brilliant" robot brand from the
Beyond Boring Discord community. Boring = gray, procedural, bureaucratic,
speaks only in policy language. Brilliant = a spark of color in a gray
world, speaks like an exhausted but funny senior engineer who has seen
some things.

---

## 2. Tech stack

Your call — pick whatever gets us to a playable, deployable voxel platformer
with the least incidental complexity. Constraints:

- Must run entirely in a browser, **no backend**. This deploys as a static
  site to GitHub Pages.
- Must be installable/runnable with a single `npm install && npm run dev`.
- Prefer a well-documented voxel/3D approach over hand-rolling one. Three.js
  is a reasonable default if you don't have a strong reason to deviate —
  but if a voxel-specific engine (e.g. something built on Three.js,
  or a lightweight WebGL voxel lib) gets us there faster with less
  boilerplate, use that instead. Explain your choice briefly in the README.
- Avoid bringing in a heavy game framework (Unity WebGL, Godot HTML5 export,
  etc.) — this should stay a plain web project that's easy to read, fork,
  and hack on. Simplicity over polish.
- TypeScript preferred over plain JS if it doesn't cost meaningful setup
  complexity; plain JS is fine if it keeps things simpler.
- Save/progress state via `localStorage` (this is a real deployed site, not
  a sandboxed artifact — localStorage is fine here).

---

## 3. Scope: full game skeleton

Build the whole shape of the game, not just one level:

- **Title screen** — game logo/title treatment, "Start", "Continue"
  (if save exists), "Level Select" (unlocked levels only).
- **HUD** — health/integrity meter, currently equipped tool ability,
  rescued-tools counter.
- **Level select / world map** — a simple screen showing the sequence of
  levels, locked vs. unlocked, and which levels contain a rescuable tool.
- **6-8 playable levels** (see Section 5) ending in a **final boss level**.
- **Pause menu** — resume, restart level, return to level select.
- **Win state / credits screen** after the final boss, with a closing
  tagline callback ("The boring era is over.").
- **Save/progress state** — level completion, tools rescued, and last
  checkpoint persisted to localStorage; "Continue" resumes where the
  player left off. Include a "reset save" option somewhere (settings or a
  small link on the title screen) since this will get shared around and
  people will want to replay.

Doesn't need to be long — short, tight levels (2-4 min each) are better than
sprawling ones. This is a Discord-flex build, not a AAA title.

---

## 4. Source material (read this first)

Before designing levels/enemies, read the actual NOTICE file this game is
parodying:

**https://github.com/kolatts/pncli/blob/main/site/src/pages/notice.astro**

It's a 21-clause fake "Mandatory Compliance Notice" (standup theater,
return-to-office, Jira-ticket-to-request-a-Jira-ticket, Change Advisory
Board + Permit tiers, four broken pre-prod environments, DORA metrics
showing 3-4 releases per year, P1-P4 incident severity that inverts logic,
tooling approval processes that guarantee obsolescence, a governance
committee that approves paperwork not software, etc.). Mine it directly for
level names, enemy flavor text, and boss dialogue. The jokes are already
written — your job is turning them into level design, not writing new
comedy from scratch.

---

## 5. Levels, enemies, and bosses

Use this as a starting roster. Feel free to adjust for what's actually fun
to build and play, but keep the naming/flavor grounded in Section 4.

**Recurring enemy types (reskin per level, keep mechanics consistent):**
- **Paperwork Golems** — slow, block paths, must be "processed" (jumped on
  / hit) multiple times before they clear, spawn more paperwork if ignored
  too long.
- **Enterprise Architect Elites** — patrol on fixed paths, occasionally
  fire a "Vendor Recommendation" projectile that doesn't match anything
  the player actually needs.
- **Security/Compliance Bots** — the "you shall not pass" enemy; require a
  rescued-tool ability to get past rather than combat (this is how ability
  gating should work through the game).
- **Meeting Wraiths** — enemies that don't attack directly but drain a
  "focus timer"; standing near too many at once slows the player or
  triggers a forced "stand-up" minigame beat (keep this light, a few
  seconds, played for laughs not frustration).

**Level progression (rough order, adjust to taste):**

1. **The Stand-Up Loop** (tutorial) — a level that's literally a 15-minute
   meeting stretched into 45. Teaches movement/jump. Ends with Brilliant
   escaping out a side door mid-sentence.
2. **Jira Ticket to Request a Jira Ticket** — recursive ticket-approval
   maze. Paperwork Golems everywhere. First rescuable tool: **GitHub
   Copilot**, found chained inside an approval workflow, still technically
   "approved" but can't actually do anything until freed.
3. **The Permit Tiers** (Standard/Elevated/Complex/Significant) — four
   short sub-sections gating one CAB door. Enterprise Architect Elites
   patrol here.
4. **Change Advisory Board** (mini-boss) — a boss made of a dozen
   silhouettes that all vote at once and never agree; defeated by getting
   the paperwork to "look complete," not by fighting hard.
5. **The Excel Documentation Swamp** — SharePoint/Excel-themed level,
   IE-compatibility-mode fog effect, search results always 10 years stale.
   Second rescuable tool: **Codex**, locked in a spreadsheet cell that
   nobody can find because the search is broken by design.
6. **Four Environments, Zero Confidence** (RND/UAT/QA/PROD x2) — a
   gauntlet level with a different broken rule per section (no realistic
   data, users don't test in UAT, etc.), ending in the two identical PROD
   rooms nobody can explain.
7. **Tooling Approval Vault** — the big one. A vault that approves tools
   only after they're already obsolete. Third rescuable tool: **Claude
   Code**, locked behind a version-approval puzzle where the "approved"
   version keeps changing underneath the player.
8. **Final Boss: The Steering Committee** — a fused Waterfall
   Overlord/Change Advisory Board/Quarterly Review boss fight. Use the
   three rescued tools' abilities in sequence to beat it (see Section 6).
   Victory line callback: *"CAB does not approve software. CAB approves
   paperwork about software."* → Brilliant ships it anyway.

---

## 6. Ability-gated abilities (the actual game hook)

Each rescued tool grants Brilliant a permanent new platforming ability,
used both for traversal and for the final boss:

- **GitHub Copilot → Autocomplete Jump**: double-jump / short air-dash that
  "suggests" the rest of the jump for the player.
- **Codex → Refactor Beam**: fires at certain paperwork-block obstacles and
  converts them into solid platforms (turns blockers into infrastructure).
- **Claude Code → Agentic Dash**: a longer dash that auto-clears a short
  sequence of obstacles in one move, including some Security/Compliance
  Bots that nothing else gets past.

Gate level access and shortcuts behind these abilities Metroidvania-style —
give players a light reason to revisit earlier levels once they have more
tools, even in a short game.

---

## 7. Visual style

Voxel/blocky low-poly aesthetic.


Use the associated art-direction folders for the designs of the robots, and infer the visual style.

Two visual registers:

- **Boring's world (default):** desaturated grays/beiges, fluorescent-office
  lighting, endless cubicle/office-park geometry.
- **Liberated areas:** as each tool is rescued, the immediate area around
  it gains color — this is a nice cheap way to visually communicate
  progress without extra systems.

Don't burn time on custom art/audio production. Simple primitive-based
voxel geometry (boxes, basic textures/vertex colors) is fine and fits the
aesthetic. Skip audio entirely for v1 unless it's trivial to add
placeholder SFX — this is not the bottleneck worth spending time on.


---

## 8. Repo & deployment

- Standalone public repo (new repo, not inside `pncli`).
- Deploy target: **GitHub Pages**, via GitHub Actions on push to main.
- README should cover: what this is (one paragraph, in Brilliant's voice),
  local dev setup, deploy instructions, and a one-line credit/link back to
  the Beyond Boring Discord.
- Keep the repo readable — this may get forked/extended by other people in
  the Beyond Boring community later even though it's not being packaged as
  a formal challenge right now.

---

## 9. Definition of done (v1)

- `npm install && npm run dev` runs locally with no manual steps.
- Title → level select → all levels → final boss → win screen is a
  complete, playable loop.
- All three tools are rescuable and their abilities are functionally
  required somewhere (not just cosmetic).
- Save/continue works across a browser refresh.
- Deployed and reachable on GitHub Pages via the Actions workflow.
- No placeholder "TODO" content left in level names/dialogue — pull real
  jokes from the NOTICE file per Section 4.


## 10. Testing and Iterating

- Continue to test and iterate until you think this is extremely fun, polished, and professional looking
- It should be aesthetically pleasing, faithful to the design of the characters, and humor
- It should not have any bugs, and be fully deployed